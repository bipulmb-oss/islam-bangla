// ইসলাম: কম্পিউটারের অ্যাপ। পাশের docs ফোল্ডারের পাতাটা Edge দিয়ে আলাদা জানালায় দেখায়।
// লেখা জমা থাকে data ফোল্ডারে (Edge-এর IndexedDB) আর সিঙ্ক চালু থাকলে GitHub-এ।
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;

[assembly: AssemblyTitle("ইসলাম")]
[assembly: AssemblyProduct("ইসলাম")]
[assembly: AssemblyVersion("3.0.0.0")]

static class Islam
{
    [STAThread]
    static void Main()
    {
        string dir = AppDomain.CurrentDomain.BaseDirectory, url = new Uri(dir + @"docs\index.html").AbsoluteUri;
        // আগে লেখা জমা থাকত D:\IslamApp-এ। প্রথমবার চালু হলে সেখান থেকে এখানে চলে আসে।
        string old = @"D:\IslamApp\data";
        while (!Directory.Exists(dir + "data") && Directory.Exists(old))
        {
            try { Directory.Move(old, dir + "data"); }
            catch (Exception)
            {
                if (MessageBox.Show("পুরনো ইসলাম অ্যাপটা এখনো খোলা আছে। ওই জানালাটা বন্ধ করে Retry চাপুন, তাহলে আপনার জমা লেখা এখানে চলে আসবে।", "ইসলাম", MessageBoxButtons.RetryCancel) == DialogResult.Cancel) return;
            }
        }
        foreach (string root in new[] { "ProgramFiles(x86)", "ProgramFiles" })
        {
            string edge = Path.Combine(Environment.GetEnvironmentVariable(root) ?? "", @"Microsoft\Edge\Application\msedge.exe");
            if (!File.Exists(edge)) continue;
            Process.Start(new ProcessStartInfo(edge, "--app=\"" + url + "\" --user-data-dir=\"" + dir + "data\" --no-first-run --no-default-browser-check --disable-features=Translate --window-size=1150,850") { UseShellExecute = false });
            return;
        }
        MessageBox.Show("Microsoft Edge পাওয়া যায়নি। Edge ইনস্টল করে আবার চালু করুন।", "ইসলাম");
    }
}
