# Git workflow for you and your friend

## One-time setup (each of you)

1. Install Git: https://git-scm.com/download/win (already present on this machine at `C:\Program Files\Git`)
2. Configure your identity:
   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "you@example.com"
   ```
3. Create a GitHub repo (github.com -> New repository) named `SpotifyClone`. Do NOT initialize with README (we already have one).

## First push (whoever owns the repo)
```bash
cd "C:\Users\Admin\Desktop\SpotifyClone"
git remote add origin https://github.com/<your-username>/SpotifyClone.git
git add .
git commit -m "Initial commit: Spotify clone (web + android + desktop scaffolds)"
git branch -M main
git push -u origin main
```

## Your friend clones
```bash
git clone https://github.com/<your-username>/SpotifyClone.git
cd SpotifyClone
npm install
npm run dev
```

## Daily workflow (both of you)
```bash
# Before starting work, get latest changes
git pull

# Make changes...

# Save your work
git add .
git commit -m "Describe what you changed"
git push
```

## Avoiding conflicts
- Work on different files when possible.
- Always `git pull` before `git push`.
- If you both edit the same file, git will ask you to resolve conflicts — open the file, keep the right version, then commit.
- Use branches for big features:
  ```bash
  git checkout -b feature/offline-download
  # work...
  git push -u origin feature/offline-download
  # open a Pull Request on GitHub
  ```

## Useful commands
- `git status` — see what changed
- `git log --oneline` — history
- `git diff` — see exact changes
- `git stash` — temporarily shelve changes
- `git checkout -- file` — discard local changes to a file
