"""Windows-only worker containment. No third-party dependencies."""
import ctypes as C
from ctypes import wintypes as W
import json
import os
import subprocess
import sys
import time

class Startup(C.Structure):
    _fields_ = [('cb', W.DWORD), ('reserved', W.LPWSTR), ('desktop', W.LPWSTR), ('title', W.LPWSTR),
                *[(n,W.DWORD) for n in ('x','y','xs','ys','xc','yc','fill','flags')],
                ('show',W.WORD),('reserved2size',W.WORD),('reserved2',C.c_void_p),
                ('stdin',W.HANDLE),('stdout',W.HANDLE),('stderr',W.HANDLE')]
class Process(C.Structure):
    _fields_ = [('process',W.HANDLE),('thread',W.HANDLE),('pid',W.DWORD),('tid',W.DWORD)]
class BasicLimit(C.Structure):
    _fields_ = [('processTime',C.c_int64),('jobTime',C.c_int64),('flags',W.DWORD),
                ('minWorking',C.c_size_t),('maxWorking',C.c_size_t),('activeLimit',W.DWORD),
                ('affinity',C.c_size_t),('priority',W.DWORD),('scheduling',W.DWORD)]
class ExtendedLimit(C.Structure):
    _fields_ = [('basic',BasicLimit),('io',C.c_uint64*6),
                *[(n,C.c_size_t) for n in ('processMemory','jobMemory','peakProcess','peakJob')]]
class Accounting(C.Structure):
    _fields_ = [('times',C.c_int64*4),('faults',W.DWORD),('total',W.DWORD),
                ('active',W.DWORD),('terminated',W.DWORD)]

def bind():
    k=C.WinDLL('kernel32',use_last_error=True)
    specs={
        'CreateJobObjectW':(W.HANDLE,[C.c_void_p,W.LPCWSTR]),
        'SetInformationJobObject':(W.BOOL,[W.HANDLE,C.c_int,C.c_void_p,W.DWORD]),
        'CreateProcessW':(W.BOOL,[W.LPCWSTR,W.LPWSTR,C.c_void_p,C.c_void_p,W.BOOL,W.DWORD,C.c_void_p,W.LPCWSTR,C.POINTER(Startup),C.POINTER(Process)]),
        'AssignProcessToJobObject':(W.BOOL,[W.HANDLE,W.HANDLE]),
        'ResumeThread':(W.DWORD,[W.HANDLE]),
        'TerminateJobObject':(W.BOOL,[W.HANDLE,W.UINT]),
        'TerminateProcess':(W.BOOL,[W.HANDLE,W.UINT]),
        'QueryInformationJobObject':(W.BOOL,[W.HANDLE,C.c_int,C.c_void_p,W.DWORD,C.c_void_p]),
        'WaitForSingleObject':(W.DWORD,[W.HANDLE,W.DWORD]),
        'GetExitCodeProcess':(W.BOOL,[W.HANDLE,C.POINTER(W.DWORD)]),
        'CloseHandle':(W.BOOL,[W.HANDLE]),
    }
    for name,(restype,argtypes) in specs.items():
        fn=getattr(k,name);fn.restype=restype;fn.argtypes=argtypes
    return k

def run(node,worker,input_file,output_file,timeout_ms):
    if os.name!='nt' or not 1<=timeout_ms<=90000:
        raise ValueError('INVALID_PLATFORM_OR_TIMEOUT')
    if not all(os.path.isabs(p) for p in (node,worker,input_file,output_file)):
        raise ValueError('ABSOLUTE_PATH_REQUIRED')
    k=bind();job=None;pi=Process();assigned=False
    result={'schema':'ZGMINI_WINDOWS_JOB_V1','terminationVerified':False,'timedOut':False,'exitCode':None,'activeProcesses':None}
    def active():
        a=Accounting()
        if not k.QueryInformationJobObject(job,1,C.byref(a),C.sizeof(a),None):
            raise OSError('JOB_QUERY_FAILED')
        return a.active
    try:
        job=k.CreateJobObjectW(None,None)
        if not job: raise OSError('JOB_CREATE_FAILED')
        limits=ExtendedLimit();limits.basic.flags=0x2000
        if not k.SetInformationJobObject(job,9,C.byref(limits),C.sizeof(limits)):
            raise OSError('JOB_LIMIT_FAILED')
        si=Startup();si.cb=C.sizeof(si)
        command=C.create_unicode_buffer(subprocess.list2cmdline([node,worker,input_file,output_file]))
        if not k.CreateProcessW(node,command,None,None,False,0x4|0x08000000,None,os.path.dirname(input_file),C.byref(si),C.byref(pi)):
            raise OSError('WORKER_CREATE_FAILED')
        if not k.AssignProcessToJobObject(job,pi.process):
            raise OSError('JOB_ASSIGN_FAILED')
        assigned=True
        if k.ResumeThread(pi.thread)!=1:
            raise OSError('WORKER_RESUME_FAILED')
        deadline=time.monotonic()+timeout_ms/1000
        while active()!=0:
            if time.monotonic()>=deadline:
                result['timedOut']=True
                if not k.TerminateJobObject(job,1): raise OSError('JOB_TERMINATE_FAILED')
                break
            time.sleep(.025)
        grace=time.monotonic()+5
        while active()!=0 and time.monotonic()<grace:
            time.sleep(.025)
        result['activeProcesses']=active()
        if result['activeProcesses']==0 and k.WaitForSingleObject(pi.process,0)==0:
            code=W.DWORD()
            if k.GetExitCodeProcess(pi.process,C.byref(code)):
                result['exitCode']=code.value
                result['terminationVerified']=True
    except Exception:
        if assigned:
            k.TerminateJobObject(job,1)
        elif pi.process:
            k.TerminateProcess(pi.process,1)
        # Failure cleanup is not evidence of termination.
    finally:
        for handle in (pi.thread,pi.process,job):
            if handle:k.CloseHandle(handle)
    return result

if __name__=='__main__':
    try:
        if len(sys.argv)!=6: raise ValueError('INVALID_ARGUMENTS')
        result=run(*sys.argv[1:5],int(sys.argv[5]))
        print(json.dumps(result,separators=(',',':')))
        sys.exit(0 if result['terminationVerified'] else 1)
    except Exception:
        print('{"schema":"ZGMINI_WINDOWS_JOB_V1","terminationVerified":false}')
        sys.exit(1)
