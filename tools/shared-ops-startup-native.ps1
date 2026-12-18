param([Parameter(Mandatory=$true)][string]$File,[Parameter(Mandatory=$true)][string]$Sid,[Parameter(Mandatory=$true)][string]$AllowedMask)
$ErrorActionPreference='Stop'
if($AllowedMask -cnotmatch '\A[0-9A-F]{8}\z'){throw 'MASK_FORMAT'}
$mask=[Convert]::ToUInt32($AllowedMask,16)
# Independently enforce the permitted read/execute rights, never accept a broader caller policy.
$policy=[uint32](0x20000000 -bor 0x00100000 -bor 0x00020000 -bor 0x80 -bor 0x20 -bor 0x8 -bor 0x1)
if($mask -ne $policy){throw 'MASK_POLICY'}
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
 [StructLayout(LayoutKind.Sequential)] public struct Luid { public uint Low; public int High; }
 [DllImport("kernel32.dll",ExactSpelling=true,CallingConvention=CallingConvention.Winapi)] public static extern IntPtr GetCurrentProcess();
 [DllImport("advapi32.dll",ExactSpelling=true,CallingConvention=CallingConvention.Winapi,SetLastError=true)]
 [return: MarshalAs(UnmanagedType.Bool)] public static extern bool OpenProcessToken(IntPtr process,uint access,out SafeFileHandle token);
 [DllImport("advapi32.dll",ExactSpelling=true,CallingConvention=CallingConvention.Winapi,SetLastError=true)]
 [return: MarshalAs(UnmanagedType.Bool)] public static extern bool GetTokenInformation(SafeFileHandle token,int kind,IntPtr buffer,uint length,out uint needed);
 [DllImport("advapi32.dll",CharSet=CharSet.Unicode,ExactSpelling=true,CallingConvention=CallingConvention.Winapi,SetLastError=true)]
 [return: MarshalAs(UnmanagedType.Bool)] public static extern bool LookupPrivilegeValueW(string system,string name,out Luid luid);
 public static void ValidatePrivileges() {
 if(Marshal.SizeOf(typeof(Luid))!=8 || Marshal.OffsetOf(typeof(Luid),"High").ToInt32()!=4)throw new InvalidOperationException("TOKEN_ABI");
 SafeFileHandle token;
 if(!OpenProcessToken(GetCurrentProcess(),8,out token))throw new IOException("TOKEN_OPEN");
 using(token) {
 Luid backup,restore;
 if(!LookupPrivilegeValueW(null,"SeBackupPrivilege",out backup)||!LookupPrivilegeValueW(null,"SeRestorePrivilege",out restore))throw new IOException("TOKEN_LOOKUP");
 uint needed;
 if(GetTokenInformation(token,3,IntPtr.Zero,0,out needed)||Marshal.GetLastWin32Error()!=122||needed<4||needed>1048576)throw new IOException("TOKEN_SIZE");
 IntPtr b=Marshal.AllocHGlobal((int)needed);
 try {
 uint actual;
 if(!GetTokenInformation(token,3,b,needed,out actual)||actual<4||actual>needed)throw new IOException("TOKEN_READ");
 int count=Marshal.ReadInt32(b);
 if(count<0||4L+12L*count!=actual)throw new IOException("TOKEN_LAYOUT");
 for(int i=0;i<count;i++){
 int offset=4+12*i;
 uint low=unchecked((uint)Marshal.ReadInt32(b,offset));int high=Marshal.ReadInt32(b,offset+4);int attributes=Marshal.ReadInt32(b,offset+8);
 if((attributes&2)!=0&&((low==backup.Low&&high==backup.High)||(low==restore.Low&&high==restore.High)))throw new IOException("TOKEN_PRIVILEGE_ENABLED");
 }
 }finally{Marshal.FreeHGlobal(b);}
 }
 }
 [StructLayout(LayoutKind.Sequential)] public struct FileIdInfo { public ulong VolumeSerialNumber; public ulong IdLow; public ulong IdHigh; }
 [DllImport("kernel32.dll",CharSet=CharSet.Unicode,ExactSpelling=true,CallingConvention=CallingConvention.Winapi,SetLastError=true)]
 [return: MarshalAs(UnmanagedType.Bool)] public static extern bool GetVolumeInformationByHandleW(SafeFileHandle h,StringBuilder volume,uint volumeSize,out uint serial,out uint maxComponent,out uint flags,StringBuilder filesystem,uint filesystemSize);
 [DllImport("kernel32.dll",ExactSpelling=true,CallingConvention=CallingConvention.Winapi,SetLastError=true)]
 [return: MarshalAs(UnmanagedType.Bool)] public static extern bool GetFileInformationByHandleEx(SafeFileHandle h,int kind,out FileIdInfo info,uint size);
 public static string[] ReadFileIdentity(SafeFileHandle h) {
 StringBuilder fs=new StringBuilder(256);uint serial,maxComponent,flags;
 if(!GetVolumeInformationByHandleW(h,null,0,out serial,out maxComponent,out flags,fs,256))throw new IOException("VOLUME_INFO");
 string type=fs.ToString();
 if(type!="NTFS" && type!="ReFS")throw new IOException("FILESYSTEM_UNSUPPORTED");
 FileIdInfo id;
 if(!GetFileInformationByHandleEx(h,18,out id,24))throw new IOException("FILE_ID");
 if(id.IdLow==0 && id.IdHigh==0)throw new IOException("FILE_ID_ZERO");
 return new string[]{type,id.VolumeSerialNumber.ToString("X16"),id.IdLow.ToString("X16")+id.IdHigh.ToString("X16")};
 }
 [DllImport("kernel32.dll",ExactSpelling=true,CallingConvention=CallingConvention.Winapi,SetLastError=true)]
 [return: MarshalAs(UnmanagedType.Bool)] public static extern bool ReadFile(SafeFileHandle h,byte[] buffer,uint count,out uint read,IntPtr overlapped);
 public static byte[] ReadBytes(SafeFileHandle h,int size) {
 if(h==null||h.IsInvalid||h.IsClosed||size<1||size>131072)throw new IOException("READ_ARGUMENT");
 byte[] result=new byte[size];byte[] chunk=new byte[Math.Min(size,16384)];int offset=0;
 while(offset<size){
 uint requested=(uint)Math.Min(chunk.Length,size-offset),read;
 if(!ReadFile(h,chunk,requested,out read,IntPtr.Zero)||read==0||read>requested)throw new IOException("READ");
 Buffer.BlockCopy(chunk,0,result,offset,(int)read);offset+=(int)read;
 }
 return result;
 }
 [StructLayout(LayoutKind.Sequential)] public struct UnicodeString { public ushort Length,MaximumLength; public IntPtr Buffer; }
 [StructLayout(LayoutKind.Sequential)] public struct ObjectAttributes { public uint Length; public IntPtr RootDirectory,ObjectName; public uint Attributes; public IntPtr SecurityDescriptor,SecurityQualityOfService; }
 [StructLayout(LayoutKind.Sequential)] public struct IoStatus { public IntPtr Status; public UIntPtr Information; }
 [DllImport("ntdll.dll",ExactSpelling=true,CallingConvention=CallingConvention.Winapi)]
 public static extern int NtCreateFile(out SafeFileHandle handle,uint access,ref ObjectAttributes attributes,out IoStatus status,IntPtr allocation,uint fileAttributes,uint share,uint disposition,uint options,IntPtr ea,uint eaLength);
 public static SafeFileHandle OpenChild(SafeFileHandle parent,string name,bool leaf) {
 if(parent==null||parent.IsClosed||parent.IsInvalid||String.IsNullOrEmpty(name)||name=="."||name==".."||name.IndexOfAny(new char[]{'\\','/',':','\0'})>=0||name.Length>255)throw new IOException("CHILD_NAME");
 IntPtr buffer=IntPtr.Zero,us=IntPtr.Zero;bool retained=false;
 try {
 parent.DangerousAddRef(ref retained);
 buffer=Marshal.StringToHGlobalUni(name);
 UnicodeString u=new UnicodeString();u.Length=(ushort)(name.Length*2);u.MaximumLength=(ushort)(u.Length+2);u.Buffer=buffer;
 us=Marshal.AllocHGlobal(Marshal.SizeOf(typeof(UnicodeString)));Marshal.StructureToPtr(u,us,false);
 ObjectAttributes a=new ObjectAttributes();a.Length=(uint)Marshal.SizeOf(typeof(ObjectAttributes));a.RootDirectory=parent.DangerousGetHandle();a.ObjectName=us;a.Attributes=0x1040;
 IoStatus status;SafeFileHandle child;
 int rc=NtCreateFile(out child,leaf?0x120081u:0x1200A0u,ref a,out status,IntPtr.Zero,0,1,1,0x00200020u|(leaf?0x40u:1u),IntPtr.Zero,0);
 if(rc!=0||child==null||child.IsInvalid){if(child!=null)child.Dispose();throw new IOException("CHILD_OPEN");}
 return child;
 }finally{if(us!=IntPtr.Zero)Marshal.FreeHGlobal(us);if(buffer!=IntPtr.Zero)Marshal.FreeHGlobal(buffer);if(retained)parent.DangerousRelease();}
 }
 public static void ValidateAbi() {
 if(Environment.OSVersion.Platform!=PlatformID.Win32NT || (IntPtr.Size!=4 && IntPtr.Size!=8) || Marshal.SizeOf(typeof(Info))!=52) throw new InvalidOperationException("ABI_SIZE");
 if(Marshal.SizeOf(typeof(FileIdInfo))!=24 || Marshal.OffsetOf(typeof(FileIdInfo),"VolumeSerialNumber").ToInt32()!=0 || Marshal.OffsetOf(typeof(FileIdInfo),"IdLow").ToInt32()!=8 || Marshal.OffsetOf(typeof(FileIdInfo),"IdHigh").ToInt32()!=16)throw new InvalidOperationException("FILE_ID_ABI");
 int ptr=IntPtr.Size;
 if(Marshal.SizeOf(typeof(UnicodeString))!=(ptr==8?16:8)||Marshal.OffsetOf(typeof(UnicodeString),"Buffer").ToInt32()!=ptr||Marshal.SizeOf(typeof(ObjectAttributes))!=(ptr==8?48:24)||Marshal.OffsetOf(typeof(ObjectAttributes),"RootDirectory").ToInt32()!=ptr||Marshal.OffsetOf(typeof(ObjectAttributes),"ObjectName").ToInt32()!=2*ptr||Marshal.OffsetOf(typeof(ObjectAttributes),"Attributes").ToInt32()!=3*ptr||Marshal.OffsetOf(typeof(ObjectAttributes),"SecurityDescriptor").ToInt32()!=4*ptr||Marshal.OffsetOf(typeof(ObjectAttributes),"SecurityQualityOfService").ToInt32()!=5*ptr||Marshal.SizeOf(typeof(IoStatus))!=2*ptr||Marshal.OffsetOf(typeof(IoStatus),"Information").ToInt32()!=ptr)throw new InvalidOperationException("CHILD_ABI");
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
[StartupNative]::ValidatePrivileges()
$trusted=@('S-1-5-18','S-1-5-32-544',$Sid)
$paths=[Collections.Generic.List[string]]::new()
if($File -cnotmatch '\A[A-Za-z]:\\[^<>:"|?*/\x00-\x1f]+\z' -or [IO.Path]::GetFullPath($File) -cne $File){throw 'PATH_CANONICAL'}
foreach($part in $File.Substring(3).Split('\')){if(!$part -or $part -eq '.' -or $part -eq '..' -or $part -match '[. ]($true){$paths.Insert(0,$q);$parent=[IO.Path]::GetDirectoryName($q);if([string]::IsNullOrEmpty($parent)){break};$q=$parent}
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
 $fileIdentity=[StartupNative]::ReadFileIdentity($h)
 $raw=[Security.AccessControl.RawSecurityDescriptor]::new([StartupNative]::Descriptor($h),0)
 if($null -eq $raw.DiscretionaryAcl -or $trusted -notcontains $raw.Owner.Value){throw 'OWNER'}
 foreach($ace in $raw.DiscretionaryAcl){
 if($ace -isnot [Security.AccessControl.CommonAce] -or $ace.IsCallback){throw 'ACE'}
 if($ace.AceQualifier -eq [Security.AccessControl.AceQualifier]::AccessAllowed){if($trusted -notcontains $ace.SecurityIdentifier.Value -and ($ace.AccessMask -band (-bnot ([int]$mask))) -ne 0){throw 'ACCESS'}}elseif($ace.AceQualifier -ne [Security.AccessControl.AceQualifier]::AccessDenied){throw 'ACE'}
 }
 [pscustomobject]@{path=$p;filesystem=$fileIdentity[0];volumeSerial64=$fileIdentity[1];fileId128=$fileIdentity[2];volume=$i.Volume;indexHigh=$i.IndexHigh;indexLow=$i.IndexLow;size=$i.SizeLow;writeHigh=$i.WriteHigh;writeLow=$i.WriteLow;links=$i.Links;attributes=$i.Attributes;sddl=$raw.GetSddlForm([Security.AccessControl.AccessControlSections]::Access -bor [Security.AccessControl.AccessControlSections]::Owner -bor [Security.AccessControl.AccessControlSections]::Group)}
}
try{
 for($j=0;$j -lt $paths.Count;$j++){
 [StartupNative]::ValidatePrivileges()
 $leaf=$j -eq ($paths.Count-1)
 $access=[uint32]0x1200A0
 if($leaf){$access=[uint32]0x120081}
 if($j -eq 0){$h=[StartupNative]::CreateFileW($paths[$j],$access,1,[IntPtr]::Zero,3,0x02200000,[IntPtr]::Zero)}else{$h=[StartupNative]::OpenChild($handles[$j-1],[IO.Path]::GetFileName($paths[$j]),$leaf)}
 if($h.IsInvalid){$h.Dispose();throw 'OPEN'}
 try{$handles.Add($h)}catch{$h.Dispose();throw};$rows.Add((Read-Info $h $paths[$j] $leaf))
 if($j -gt 0 -and ($rows[$j].volumeSerial64 -cne $rows[0].volumeSerial64 -or $rows[$j].filesystem -cne $rows[0].filesystem)){throw 'VOLUME_DRIFT'}
 }
 $bytes=[StartupNative]::ReadBytes($handles[$handles.Count-1],[int]$rows[$rows.Count-1].size)
 for($j=0;$j -lt $paths.Count;$j++){if((Read-Info $handles[$j] $paths[$j] ($j -eq ($paths.Count-1)) | ConvertTo-Json -Compress) -cne ($rows[$j] | ConvertTo-Json -Compress)){throw 'DRIFT'}}
 [pscustomobject]@{rows=$rows.ToArray();bytes=[Convert]::ToBase64String($bytes)} | ConvertTo-Json -Depth 5 -Compress
}finally{for($j=$handles.Count-1;$j -ge 0;$j--){$handles[$j].Dispose()}}
 -or $part -match '^(CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|COM[1-9¹²³]|LPT[1-9¹²³])(\.|$)'){throw 'PATH_COMPONENT'}}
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
 $fileIdentity=[StartupNative]::ReadFileIdentity($h)
 $raw=[Security.AccessControl.RawSecurityDescriptor]::new([StartupNative]::Descriptor($h),0)
 if($null -eq $raw.DiscretionaryAcl -or $trusted -notcontains $raw.Owner.Value){throw 'OWNER'}
 foreach($ace in $raw.DiscretionaryAcl){
 if($ace -isnot [Security.AccessControl.CommonAce] -or $ace.IsCallback){throw 'ACE'}
 if($ace.AceQualifier -eq [Security.AccessControl.AceQualifier]::AccessAllowed){if($trusted -notcontains $ace.SecurityIdentifier.Value -and ($ace.AccessMask -band (-bnot ([int]$mask))) -ne 0){throw 'ACCESS'}}elseif($ace.AceQualifier -ne [Security.AccessControl.AceQualifier]::AccessDenied){throw 'ACE'}
 }
 [pscustomobject]@{path=$p;filesystem=$fileIdentity[0];volumeSerial64=$fileIdentity[1];fileId128=$fileIdentity[2];volume=$i.Volume;indexHigh=$i.IndexHigh;indexLow=$i.IndexLow;size=$i.SizeLow;writeHigh=$i.WriteHigh;writeLow=$i.WriteLow;links=$i.Links;attributes=$i.Attributes;sddl=$raw.GetSddlForm([Security.AccessControl.AccessControlSections]::Access -bor [Security.AccessControl.AccessControlSections]::Owner -bor [Security.AccessControl.AccessControlSections]::Group)}
}
try{
 for($j=0;$j -lt $paths.Count;$j++){
 [StartupNative]::ValidatePrivileges()
 $leaf=$j -eq ($paths.Count-1)
 $access=[uint32]0x20080
 if($leaf){$access=[uint32]0x20081}
 $h=[StartupNative]::CreateFileW($paths[$j],$access,1,[IntPtr]::Zero,3,0x02200000,[IntPtr]::Zero)
 if($h.IsInvalid){$h.Dispose();throw 'OPEN'}
 try{$handles.Add($h)}catch{$h.Dispose();throw};$rows.Add((Read-Info $h $paths[$j] $leaf))
 if($j -gt 0 -and ($rows[$j].volumeSerial64 -cne $rows[0].volumeSerial64 -or $rows[$j].filesystem -cne $rows[0].filesystem)){throw 'VOLUME_DRIFT'}
 }
 $bytes=[StartupNative]::ReadBytes($handles[$handles.Count-1],[int]$rows[$rows.Count-1].size)
 for($j=0;$j -lt $paths.Count;$j++){if((Read-Info $handles[$j] $paths[$j] ($j -eq ($paths.Count-1)) | ConvertTo-Json -Compress) -cne ($rows[$j] | ConvertTo-Json -Compress)){throw 'DRIFT'}}
 [pscustomobject]@{rows=$rows.ToArray();bytes=[Convert]::ToBase64String($bytes)} | ConvertTo-Json -Depth 5 -Compress
}finally{for($j=$handles.Count-1;$j -ge 0;$j--){$handles[$j].Dispose()}}
