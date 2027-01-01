// 寄愿存储配置
// ─────────────────────────────────────────────────────────────
// 方案 A（推荐）：GITHUB_WISH_SYNC.mode = 'gist' —— 心愿自动同步到一个 GitHub Gist
//   优点：公开可读、免服务器、永久保存、所有人可见；写入走 fetch-merge-write。
//   准备步骤：
//   1. 在 GitHub 网页上创建一个 Secret Gist（或任意 gist），把首条内容改成 {"wishes":[]}，
//      从地址栏复制它的 id（https://gist.github.com/<用户名>/<gistId> 末段）。
//   2. GitHub → Settings → Developer settings → Personal access tokens →
//      Fine-grained tokens：Repository access 选「Only select repositories」随便挑一个，
//      Permissions 里 Gists 选 Read and write（或用 Classic token 勾选 gist）。
//   3. 把 token 与 gistId 填到下方。
//   ⚠ 风险说明：token 会打包进前端 JS，访问者可从源码中提取。请只授予 gist 最小权限，
//   且理解最坏后果是他人可改写该 gist 心愿文件；不要复用其他用途的 token。
//
// 方案 B：GITHUB_WISH_SYNC.mode = 'repo' —— 心愿写入仓库中的 JSON 文件（contents API）
//   1. 建议单独建一个 data 分支（如 `wishes-data`）存放 wishes.json，
//      token 用 Fine-grained，只授权该仓库 Contents: Read and write。
//   2. repo 填 '用户名/仓库名'，path 填 'wishes.json'，branch 填数据分支。
//   ⚠ 风险：同方案 A，token 会暴露，务必最小权限、限定单仓库单分支。
//
// 方案 C：WISH_STORE.endpoint —— 自建云端（如 Supabase REST），见下方注释。
//
// 都不配置时：心愿保存在本机浏览器，并提供导出 / 导入备份。

export const GITHUB_WISH_SYNC = {
  // '' | 'gist' | 'repo'
  mode: '',
  // 方案 A：gist id（地址栏末段）；方案 B 留空
  gistId: '',
  // GitHub Personal Access Token（最小权限，见上方风险说明）
  token: '',
  // 方案 B：'用户名/仓库名'
  repo: '',
  // 方案 B：数据分支
  branch: 'main',
  // 方案 B：仓库内 JSON 文件路径（gist 模式下同时作为 gist 文件名）
  path: 'wishes.json',
  // 列表展示上限
  limit: 60
}

export const WISH_STORE = {
  // 示例（Supabase）：
  // endpoint: 'https://xxxxx.supabase.co/rest/v1/wishes',
  // headers: {
  //   apikey: '<你的 anon key>',
  //   Authorization: 'Bearer <你的 anon key>',
  //   Prefer: 'return=minimal',
  //   'Content-Type': 'application/json'
  // },
  // listQuery: '?select=id,text,created_at&order=created_at.desc&limit=60'
  endpoint: '',
  headers: {},
  listQuery: '?order=created_at.desc&limit=60',
  textField: 'text'
}
