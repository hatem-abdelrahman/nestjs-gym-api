# How to Push this Project to GitHub

Follow these steps to initialize Git and push the NestJS Gym Booking API to your GitHub account.

---

## Prerequisites
1. Ensure [Git is installed](https://git-scm.com/) on your local machine.
2. Ensure you have a GitHub account.
3. Keep your `.env` file secret! The `.gitignore` is already set up to exclude it.

---

## Step-by-Step Instructions

### Step 1: Open Terminal in the Project Directory
Navigate to the root directory of your project:
```bash
cd "d:\Gym Booking API"
```

### Step 2: Initialize Git Repository
Run the following command to initialize Git:
```bash
git init
```

### Step 3: Check Excluded Files
Verify that `.gitignore` is active and correct. Running:
```bash
git status
```
should show that `node_modules/`, `/generated/prisma`, and `.env` are NOT staged or listed as untracked files.

### Step 4: Stage Files for Commit
Add all files to your local Git index:
```bash
git add .
```

### Step 5: Create Initial Commit
Commit the staged files to your local repository history:
```bash
git commit -m "feat: initial commit - nestjs gym booking api"
```

### Step 6: Create a New Repository on GitHub
1. Log into your account at [GitHub](https://github.com).
2. Click the **New** repository button in the top-left or top-right.
3. Fill in a repository name (e.g., `nestjs-gym-booking-api`).
4. Keep the repository public or private, but **do NOT** check "Add a README file", "Add .gitignore", or "Choose a license" (as our project already has these).
5. Click **Create repository**.

### Step 7: Link Local Repository to GitHub
Copy the remote repository URL from GitHub (it will look like `https://github.com/your-username/nestjs-gym-booking-api.git`) and run:
```bash
# Rename the default branch to 'main'
git branch -M main

# Link the remote URL as 'origin'
git remote add origin https://github.com/your-username/nestjs-gym-booking-api.git
```

### Step 8: Push to GitHub
Push your local main branch commits to GitHub:
```bash
git push -u origin main
```

---

## Subsequent Updates
Whenever you make changes to your codebase and want to push them:
```bash
git add .
git commit -m "description of changes"
git push
```
