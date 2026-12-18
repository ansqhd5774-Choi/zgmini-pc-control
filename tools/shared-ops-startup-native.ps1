param([Parameter(Mandatory=$true)][string]$File,[Parameter(Mandatory=$true)][string]$Sid)
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)
if ([Security.Principal.WindowsIdentity]::GetCurrent().User.Value -cne $Sid) { throw 'SID' }
Add-Type -TypeDefinition @'
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using Microsoft.Win32.SafeHandles;
public static class StartupNative {
 [StructLayout(LayoutKind.Sequential)] public struct Info {
 public uint Attributes,CreationLow,CreationHigh,AccessLow,AccessHigh,WriteLow,WriteHigh,Volume,SizeHigh,SizeLow,Links,IndexHigh,IndexLow;
 }
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true,ExactSpelling=true,CallingConvention=CallingConvention.Winapi)] public static extern SafeFileHandle CreateFileW(string p,uint access,uint share,IntPtr security,uint disposition,uint flags,IntPtr template);
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,SetLastError=true,ExactSpelling=true,CallingConvention=CallingConvention.Winapi)] public static extern uint GetFinalPathNameByHandleW(SafeFileHandle h,StringBuilder p,uint size,uint flags);
 [DllImport("kernel32.dll",SetLastError=true,ExactSpelling=true,CallingConvention=CallingConvention.Winapi)]
 [return: MarshalAs(UnmanagedType.Bool)] public static extern bool GetFileInformationByHandle(SafeFileHandle h,out Info i);
 [DllImport("advapi32.dll",ExactSpelling=true,CallingConvention=CallingConvention.Winapi)] public static extern uint GetSecurityInfo(SafeFileHandle h,uint type,uint flags,out IntPtr owner,out IntPtr group,out IntPtr dacl,out IntPtr sacl,out IntPtr sd);
 [DllImport("advapi32.dll",ExactSpelling=true,CallingConvention=CallingConvention.Winapi)] public static extern uint GetSecurityDescriptorLength(IntPtr sd);
 [DllImport("kernel32.dll",ExactSpelling=true,CallingConvention=CallingConvention.Winapi)] public static extern IntPtr LocalFree(IntPtr p);
 public static void ValidateAbi() {
 if(Environment.OSVersion.Platform!=PlatformID.Win32NT || (IntPtr.Size!=4 && IntPtr.Size!=8) || Marshal.SizeOf(typeof(Info))!=52) throw new InvalidOperationException("ABI_SIZE");
 string[] fields={"Attributes","CreationLow","CreationHigh","AccessLow","AccessHigh","WriteLow","WriteHigh","Volume","SizeHigh","SizeLow","Links","IndexHigh","IndexLow"};
 for(int i=0;i<fields.Length;i++) if(Marshal.OffsetOf(typeof(Info),fields[i]).ToInt64()!=4L*i) throw new InvalidOperationException("ABI_OFFSET");
 }
 public static byte[] Descriptor(SafeFileHandle h) {
 IntPtr o,g,d,s,p; uint rc=GetSecurityInfo(h,1,7,out o,out g,out d,out s,out p);
 try { if(rc!=0 || p==IntPtr.Zero) throw new IOException("ACL"); uint n=GetSecurityDescriptorLength(p); if(n==0||n>65536)throw new IOException("ACL_SIZE"); byte[] b=new byte[n];Marshal.Copy(p,b,0,(int)n);return b; } finally {if(p!=IntPtr.Zero && LocalFree(p)!=IntPtr.Zero)throw new IOException("ACL_FREE");}
 }
}
'@
[StartupNative]::ValidateAbi()
$trusted=@('S-1-5-18','S-1-5-32-544',$Sid)
$paths=[Collections.Generic.List[string]]::new()
$q=$File
while($true){$paths.Insert(0,$q);$parent=[IO.Path]::GetDirectoryName($q);if([string]::IsNullOrEmpty($parent)){break};$q=$parent}
$handles=[Collections.Generic.List[Microsoft.Win32.SafeHandles.SafeFileHandle]]::new()
$rows=[Collections.Generic.List[object]]::new()
function Read-Info($h,$p,$leaf){
 $i=New-Object StartupNative+Info
 if(-not [StartupNative]::GetFileInformationByHandle($h,[ref]$i)){throw 'INFO'}
 if(($i.Attributes -band 1024) -ne 0){throw 'REPARSE'}
 if($leaf){if(($i.Attributes -band 16) -ne 0 -or $i.Links -ne 1 -or $i.SizeHigh -ne 0 -or $i.SizeLow -lt 1 -or $i.SizeLow -gt 131072){throw 'FILE'}}elseif(($i.Attributes -band 16) -eq 0){throw 'DIRECTORY'}
 $sb=[Text.StringBuilder]::new(32768)
 $n=[StartupNative]::GetFinalPathNameByHandleW($h,$sb,32768,0)
 if($n -eq 0 -or $n -ge 32768 -or $sb.ToString() -ine ('\\?\'+$p)){throw 'FINAL_PATH'}
 $raw=[Security.AccessControl.RawSecurityDescriptor]::new([StartupNative]::Descriptor($h),0)
 if($null -eq $raw.DiscretionaryAcl -or $trusted -notcontains $raw.Owner.Value){throw 'OWNER'}
 foreach($ace in $raw.DiscretionaryAcl){
 if($ace -isnot [Security.AccessControl.CommonAce] -or $ace.IsCallback){throw 'ACE'}
 if($ace.AceQualifier -eq [Security.AccessControl.AceQualifier]::AccessAllowed){if($trusted -notcontains $ace.SecurityIdentifier.Value -and ($ace.AccessMask -band (-bnot ([int]0x201200A9))) -ne 0){throw 'ACCESS'}}elseif($ace.AceQualifier -ne [Security.AccessControl.AceQualifier]::AccessDenied){throw 'ACE'}
 }
 [pscustomobject]@{path=$p;volume=$i.Volume;indexHigh=$i.IndexHigh;indexLow=$i.IndexLow;size=$i.SizeLow;writeHigh=$i.WriteHigh;writeLow=$i.WriteLow;links=$i.Links;attributes=$i.Attributes;sddl=$raw.GetSddlForm([Security.AccessControl.AccessControlSections]::Access -bor [Security.AccessControl.AccessControlSections]::Owner -bor [Security.AccessControl.AccessControlSections]::Group)}
}
try{
 for($j=0;$j -lt $paths.Count;$j++){
 $leaf=$j -eq ($paths.Count-1)
 $access=[uint32]0x20080
 if($leaf){$access=[uint32]0x20081}
 $h=[StartupNative]::CreateFileW($paths[$j],$access,1,[IntPtr]::Zero,3,0x02200000,[IntPtr]::Zero)
 if($h.IsInvalid){$h.Dispose();throw 'OPEN'}
 $handles.Add($h);$rows.Add((Read-Info $h $paths[$j] $leaf))
 }
 $stream=[IO.FileStream]::new($handles[$handles.Count-1],[IO.FileAccess]::Read)
 try{
 $bytes=New-Object byte[] ([int]$rows[$rows.Count-1].size)
 $offset=0
 while($offset -lt $bytes.Length){$n=$stream.Read($bytes,$offset,$bytes.Length-$offset);if($n -le 0){throw 'READ'};$offset+=$n}
 for($j=0;$j -lt $paths.Count;$j++){if((Read-Info $handles[$j] $paths[$j] ($j -eq ($paths.Count-1)) | ConvertTo-Json -Compress) -cne ($rows[$j] | ConvertTo-Json -Compress)){throw 'DRIFT'}}
 [pscustomobject]@{rows=$rows.ToArray();bytes=[Convert]::ToBase64String($bytes)} | ConvertTo-Json -Depth 5 -Compress
 }finally{$stream.Dispose()}
}finally{for($j=$handles.Count-1;$j -ge 0;$j--){$handles[$j].Dispose()}}
