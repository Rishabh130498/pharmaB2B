# Backend Commands Guide

This guide details useful commands for running, logging, and managing the backend server.

---

## 1. Running the Server & Logging

### Standard Run (Terminal Logs Only)
Starts the backend development server in interactive mode. Logs will print directly to the terminal in real-time.
```bash
npm run dev
```

---

### Run in Background (File Logs Only)
Starts the backend development server and redirects all terminal output (stdout) and error streams (stderr) to a log file.
```powershell
npm run dev *> backend.log
```

---

### Run and Log to Both (Terminal & File Logs)
Starts the backend server, displays the real-time logs in the terminal window, and simultaneously writes a copy of all logs to `backend.log`.
```powershell
npm run dev 2>&1 | Tee-Object -FilePath "backend.log"
```

---

*Note: You can add more database commands, migrations, or utility scripts to this document in the future.*
