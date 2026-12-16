# Contributing Guide

Thank you for contributing to the **Clinical Report Analyzer & Decision Support System**!

## Development Workflow

1. **Create a branch** from `main` for each feature or learning step:
   ```bash
   git checkout -b feat/database-connection
   ```
2. **Keep secrets safe**:
   - Never commit `.env.local`, API keys, or MongoDB credentials.
   - Only update `.env.example` when adding a new configuration variable.
3. **Never commit real patient data**:
   - Use anonymized or synthetic sample reports for testing.
   - Keep test uploads inside ignored directories (`/uploads/`).
4. **Commit clearly** using conventional prefixes:
   - `feat:` new feature (e.g., `feat: add mongoose patient schema`)
   - `fix:` bug fix
   - `docs:` documentation updates
   - `chore:` tooling, dependencies, or config updates
5. **Open a Pull Request** describing what changed and how you tested it.
