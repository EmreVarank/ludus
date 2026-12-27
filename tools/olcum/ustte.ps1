# Yalnizca verilen islemin (olcum icin acilan Chrome) penceresini ustte tutar.
param([Parameter(Mandatory)][int]$Islem)
Add-Type @'
using System;
using System.Runtime.InteropServices;
public class Pencere {
  delegate bool Each(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(Each f, IntPtr l);
  [DllImport("user32.dll")] static extern int GetWindowThreadProcessId(IntPtr h, out int p);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int t, uint f);
  public static int Top(int pid) {
    int n = 0;
    EnumWindows((h, l) => {
      int p; GetWindowThreadProcessId(h, out p);
      // Boyut ve yer degismez, odak alinmaz.
      if (p == pid && IsWindowVisible(h) && SetWindowPos(h, new IntPtr(-1), 0, 0, 0, 0, 0x13)) n++;
      return true;
    }, IntPtr.Zero);
    return n;
  }
}
'@
for ($i = 0; $i -lt 20; $i++) {
  if ([Pencere]::Top($Islem) -gt 0) { exit 0 }
  Start-Sleep -Milliseconds 150
}
exit 1
