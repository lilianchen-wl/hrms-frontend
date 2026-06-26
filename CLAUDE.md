# tpe-doit-ict-hrms-frontend

本 repo 是「資通人力管理系統」的 **frontend**。對應 backend 在同層 `../tpe-doit-ict-hrms-backend`（獨立 git repo，非 submodule）。

## openspec / GitHub Project 架構

前後端各自獨立管理 openspec，共用 GitHub Project #20（`Koafaith` org）。

- ✅ 本 repo 的 `openspec/changes/` 只描述 frontend 變更；issue 由 `/koa-claude-skills:project-sync-spec` 自動派到 frontend repo
- ❌ **不要**把 backend 列入 `.koa-project/config.yml` 的 `additional_repos`（會雙寫 labels / PR template）
- ❌ **不要**用 `metadata.yml` 的 `primary_repo: backend` 把 issue 派到 backend repo（那是給單 openspec 架構用的，本專案走雙 openspec）
- ✅ 後端的 spec 同步請到 backend repo cd 進去再跑

config: `.koa-project/config.yml`（已 commit；`additional_repos: []`）
