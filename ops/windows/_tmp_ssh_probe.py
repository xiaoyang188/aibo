import paramiko

host = "8.163.16.142"
candidates = [
    ("root", "baotaevSZ1EN"),
    ("user", "baotaevSZ1EN"),
    ("admin", "baotaevSZ1EN"),
]

for user, pwd in candidates:
    c = paramiko.SSHClient()
    c.set_missing_host_key_policy(paramiko.AutoAddPolicy())
    try:
        c.connect(
            host,
            username=user,
            password=pwd,
            timeout=12,
            allow_agent=False,
            look_for_keys=False,
        )
        cmd = (
            "whoami; hostname; "
            "ls -la /www/wwwroot 2>/dev/null | head -40; "
            "pm2 list 2>/dev/null | head -30; "
            "find /www /root /home /opt /data /srv -maxdepth 4 "
            "-type d \\( -iname '*aibo*' -o -iname '*server*' \\) 2>/dev/null | head -60"
        )
        _stdin, stdout, stderr = c.exec_command(cmd)
        print("SUCCESS", user)
        print(stdout.read().decode("utf-8", "ignore"))
        err = stderr.read().decode("utf-8", "ignore")
        if err:
            print("STDERR", err[:800])
        c.close()
        break
    except Exception as e:
        print("FAIL", user, type(e).__name__, e)
