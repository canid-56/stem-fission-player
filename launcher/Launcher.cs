// Stem Fission Player launcher (Windows). Build: launcher\build.ps1
//
// Double-click to start. On first run it downloads a private copy of uv (a pinned version,
// checked by SHA-256), lets uv install its own Python 3.12 and the libraries into the app's
// .venv, then starts the app and opens the browser. Nothing is installed system-wide, and a
// Python, conda or uv that the user already has is neither used nor touched.
//
// Next to the app's files (pyproject.toml + backend\) it runs that copy. Anywhere else
// (e.g. downloaded alone from GitHub Releases) it first downloads the matching app version
// into %LOCALAPPDATA%\StemFissionPlayer.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;

[assembly: System.Reflection.AssemblyTitle("Stem Fission Player")]
[assembly: System.Reflection.AssemblyProduct("Stem Fission Player")]
[assembly: System.Reflection.AssemblyCompany("canid-56")]
[assembly: System.Reflection.AssemblyVersion("0.1.0.0")]
[assembly: System.Reflection.AssemblyFileVersion("0.1.0.0")]

static class Launcher
{
    const string AppVersion = "0.1.0";
    const string Repo = "canid-56/stem-fission-player";
    const string UvVersion = "0.14.0";
    const string UvSha256 = "4599e5fcab7f4eb1c1524c2ead0a95f825971b5d32015cdc22477193b4b7e27f";

    static readonly string DataDir = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "StemFissionPlayer");

    static int Main(string[] args)
    {
        Console.OutputEncoding = Encoding.UTF8;
        Console.Title = "Stem Fission Player";
        ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
        try
        {
            Say("");
            Say("  ===== Stem Fission Player =====", ConsoleColor.Cyan);
            Say("");
            Directory.CreateDirectory(DataDir);
            string app = FindApp() ?? DownloadApp();
            string uv = EnsureUv();
            var env = CleanEnv();

            Say(L("  Python と必要なライブラリを確認しています…", "  Checking Python and the libraries…"));
            Say(L("  （初回は数GBのダウンロードがあるため、10〜20分かかることがあります）", "  (the first run downloads a few GB and can take 10-20 minutes)"));
            if (Run(uv, "sync --frozen", app, env) != 0)
                return Fail(L("ライブラリの準備に失敗しました。インターネット接続と空き容量（10GB程度）を確認してください。", "Could not set up the libraries. Check the internet connection and free disk space (about 10 GB)."));

            int port = FreePort();
            Say("");
            Say(L("  起動しています…（少しするとブラウザが開きます）", "  Starting… (the browser opens in a moment)"), ConsoleColor.Cyan);
            Say(L("  終了するときは、このウィンドウを閉じてください。", "  To quit, close this window."));
            string extra = string.Join(" ", args.Select(Quote));
            int code = Run(uv, "run --frozen python -m backend --open --port " + port + " " + extra, app, env);
            if (code != 0)
                return Fail(L("起動できませんでした。上のメッセージと README の「困ったときは」を確認してください。", "Could not start. See the messages above and Troubleshooting in the README."));
            return 0;
        }
        catch (Exception e)
        {
            return Fail(e.Message);
        }
    }

    // ------------------------------------------------------------------ app files
    static bool IsApp(string dir)
    {
        return File.Exists(Path.Combine(dir, "pyproject.toml")) && File.Exists(Path.Combine(dir, "backend", "main.py"));
    }

    static string FindApp()
    {
        string here = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
        return IsApp(here) ? here : null;
    }

    static string DownloadApp()
    {
        string dir = Path.Combine(DataDir, "app-" + AppVersion);
        if (IsApp(dir)) return dir;
        Say(L("  アプリ本体（v" + AppVersion + "）をダウンロードしています…", "  Downloading the app (v" + AppVersion + ")…"));
        string zip = Path.Combine(DataDir, "app-" + AppVersion + ".zip");
        Download("https://github.com/" + Repo + "/archive/refs/tags/v" + AppVersion + ".zip", zip);
        string tmp = dir + ".tmp";
        if (Directory.Exists(tmp)) Directory.Delete(tmp, true);
        ZipFile.ExtractToDirectory(zip, tmp);
        File.Delete(zip);
        string inner = Directory.GetDirectories(tmp).Single();   // stem-fission-player-0.1.0
        if (Directory.Exists(dir)) Directory.Delete(dir, true);
        Directory.Move(inner, dir);
        Directory.Delete(tmp, true);
        if (!IsApp(dir)) throw new Exception(L("ダウンロードしたアプリ本体が壊れています。もう一度起動してください。", "The downloaded app is broken. Please start again."));
        return dir;
    }

    // ------------------------------------------------------------------ uv
    static string EnsureUv()
    {
        string dir = Path.Combine(DataDir, "uv-" + UvVersion);
        string exe = Path.Combine(dir, "uv.exe");
        if (File.Exists(exe)) return exe;
        Say(L("  準備用のツール（uv " + UvVersion + "）をダウンロードしています…", "  Downloading the setup tool (uv " + UvVersion + ")…"));
        string zip = Path.Combine(DataDir, "uv.zip");
        Download("https://github.com/astral-sh/uv/releases/download/" + UvVersion + "/uv-x86_64-pc-windows-msvc.zip", zip);
        if (Sha256(zip) != UvSha256)
        {
            File.Delete(zip);
            throw new Exception(L("ダウンロードしたツールが壊れています（ハッシュ不一致）。もう一度起動してください。", "The downloaded tool is broken (hash mismatch). Please start again."));
        }
        if (Directory.Exists(dir)) Directory.Delete(dir, true);
        ZipFile.ExtractToDirectory(zip, dir);
        File.Delete(zip);
        return exe;
    }

    // Variables that could make uv or Python pick up the user's own installations.
    static readonly string[] Drop = {
        "PYTHONPATH", "PYTHONHOME", "PYTHONSTARTUP", "PYTHONUSERBASE", "PYTHONNOUSERSITE", "PYTHONSAFEPATH",
        "VIRTUAL_ENV", "CONDA_PREFIX", "CONDA_DEFAULT_ENV", "CONDA_SHLVL", "CONDA_PYTHON_EXE",
        "UV_PYTHON", "UV_PROJECT_ENVIRONMENT", "UV_INDEX_URL", "UV_EXTRA_INDEX_URL", "UV_INDEX",
        "UV_DEFAULT_INDEX", "UV_SYSTEM_PYTHON", "UV_NO_SYNC", "UV_OFFLINE", "PIP_INDEX_URL", "PIP_EXTRA_INDEX_URL",
    };

    static Dictionary<string, string> CleanEnv()
    {
        var env = new Dictionary<string, string>();
        foreach (string k in Drop) env[k] = null;
        env["UV_PYTHON_PREFERENCE"] = "only-managed";       // uv's own Python, never the user's
        env["UV_PYTHON_INSTALL_DIR"] = Path.Combine(DataDir, "python");
        env["UV_NO_CONFIG"] = "1";                          // ignore the user's uv.toml
        env["PYTHONIOENCODING"] = "utf-8";
        env["PYTHONUTF8"] = "1";
        env["PYTHONNOUSERSITE"] = "1";                      // ignore packages in the user's site dir
        env["STEM_FISSION_PLAYER_DATA"] = DataDir;          // models + settings, shared by all versions
        return env;
    }

    // ------------------------------------------------------------------ helpers
    static int Run(string exe, string arguments, string cwd, Dictionary<string, string> env)
    {
        var psi = new ProcessStartInfo(exe, arguments) { UseShellExecute = false, WorkingDirectory = cwd };
        foreach (var kv in env)
        {
            if (kv.Value == null) psi.EnvironmentVariables.Remove(kv.Key);
            else psi.EnvironmentVariables[kv.Key] = kv.Value;
        }
        using (var p = Process.Start(psi))
        {
            p.WaitForExit();
            return p.ExitCode;
        }
    }

    static void Download(string url, string path)
    {
        using (var wc = new WebClient())
        {
            wc.Headers.Add("User-Agent", "stem-fission-player-launcher");
            int last = -1;
            wc.DownloadProgressChanged += (s, e) =>
            {
                if (e.ProgressPercentage / 10 != last)
                {
                    last = e.ProgressPercentage / 10;
                    Console.Write("\r    " + (e.TotalBytesToReceive > 0 ? e.ProgressPercentage + "%" : (e.BytesReceived >> 20) + " MB") + "   ");
                }
            };
            var task = wc.DownloadFileTaskAsync(new Uri(url), path);
            try { task.Wait(); }
            catch (AggregateException e)
            {
                throw new Exception(L("ダウンロードできませんでした（" + e.InnerException.Message + "）。インターネット接続を確認してください。", "Download failed (" + e.InnerException.Message + "). Check the internet connection."));
            }
            Console.WriteLine(L("\r    完了        ", "\r    done        "));
        }
    }

    static string Sha256(string path)
    {
        using (var s = File.OpenRead(path))
        using (var h = SHA256.Create())
            return BitConverter.ToString(h.ComputeHash(s)).Replace("-", "").ToLowerInvariant();
    }

    static int FreePort()
    {
        foreach (int p in new[] { 8010, 8011, 8012, 8013 })
        {
            try { var l = new TcpListener(IPAddress.Loopback, p); l.Start(); l.Stop(); return p; }
            catch (SocketException) { }
        }
        var any = new TcpListener(IPAddress.Loopback, 0);
        any.Start();
        int port = ((IPEndPoint)any.LocalEndpoint).Port;
        any.Stop();
        return port;
    }

    static string Quote(string a)
    {
        return a.Contains(" ") ? "\"" + a + "\"" : a;
    }

    static readonly bool Ja = System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "ja";

    static string L(string ja, string en)
    {
        return Ja ? ja : en;
    }

    static void Say(string text, ConsoleColor? color = null)
    {
        if (color.HasValue) Console.ForegroundColor = color.Value;
        Console.WriteLine(text);
        Console.ResetColor();
    }

    static int Fail(string msg)
    {
        Say("");
        Say("  " + msg, ConsoleColor.Red);
        Say(L("  困ったときは https://github.com/" + Repo + " の README を見てください。", "  For help, see the README at https://github.com/" + Repo));
        Say("");
        Console.Write(L("  Enter キーで閉じます", "  Press Enter to close"));
        Console.ReadLine();
        return 1;
    }
}
