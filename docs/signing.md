# 安装包代码签名
普通 Desktop CI **不读取密钥**，输出 muyu-dev-* 开发包：Windows 未签名，macOS 使用 ad-hoc 签名并验证应用完整性。ad-hoc 不是 Apple Developer ID，不能代替正式公证。
正式版运行 [Signed Desktop Packages](https://github.com/lemnt-ai/muyu-desktop/actions/workflows/signed-desktop.yml)，仅 main 分支手动触发，可选择 macOS、Windows 或 all。任一必需凭证缺失、签名、公证或验证失败即停止，不上传该平台的签名产物。不自动创建 GitHub Release。正式签名私钥不应发送到聊天、提交仓库或打印到日志。

## macOS
需要有效的 Apple Developer ID Application 证书（非 Apple Development）及 Apple 公证账户。前往 GitHub 仓库 Settings → Environments，创建 `signing-macos`，部署分支限制 main，建议设置保护审批。配置环境 Secrets：
- `APPLE_CERTIFICATE`：带私钥的 Developer ID Application .p12 文件 base64（本机 `openssl base64 -A -in certificate.p12`）
- `APPLE_CERTIFICATE_PASSWORD`：导出 .p12 时的密码。
- `APPLE_SIGNING_IDENTITY`：完整证书名称，以 Developer ID Application: 开头（本机 `security find-identity -v -p codesigning`）。
- `APPLE_API_ISSUER`、`APPLE_API_KEY`：App Store Connect 团队 API Issuer ID 和 Key ID。
- `APPLE_API_KEY_BASE64`：对应 .p8 私钥 base64（本机 `openssl base64 -A -in AuthKey_XXXX.p8`）。

Tauri 对 .app 使用正式身份签名并公证，脚本额外公证 DMG、附加公证票据并检查 Gatekeeper。两个架构独立生成 DMG 和 SHA256。正式签名需要启用 Hardened Runtime（Tauri 默认开启），不额外开放权限。签名不代替用户授权系统的输入监控。

## Windows
本流水线使用 Microsoft Azure Artifact Signing（原 Trusted Signing），不要求导出 Windows 私钥。需已有支持公开信任的签名账户、身份验证、证书配置文件，以及只拥有对应证书配置文件签名角色的 Entra 应用。若已有其他受信任 CA 的硬件证书，可在有授权硬件/签名工具的构建机通过 Tauri `bundle.windows.signCommand` 接入对应签名命令；不建议在云端导出受保护私钥。
创建 GitHub Environment `signing-windows`，限制 main，建议设置保护审批。配置环境 Secrets：
- `AZURE_CLIENT_ID`、`AZURE_TENANT_ID`、`AZURE_CLIENT_SECRET`（专用签名服务主体，最小权限）。
配置环境 Variables：
- `AZURE_SIGNING_ENDPOINT`（账号所在区域的官方 HTTPS 地址）
- `AZURE_SIGNING_ACCOUNT`（签名账号名称）
- `AZURE_SIGNING_PROFILE`（公开信任证书配置文件名称）

微软官方 SignTool 和 Artifact Signing 客户端对应用 EXE 和 MSI/NSIS 安装器在打包时签名并添加 RFC 3161 时间戳。完成后验证应用与两个安装器均为有效的带时间戳 Authenticode 签名，生成 SHA256 清单。正式签名也不能保证新发布者立即具有 SmartScreen 信誉。
参考：[Tauri macOS 签名](https://v2.tauri.app/distribute/sign/macos/) · [Tauri Windows 签名](https://v2.tauri.app/distribute/sign/windows/) · [Microsoft Artifact Signing](https://learn.microsoft.com/en-us/azure/artifact-signing/how-to-signing-integrations)。

## 下载及真机验收
Actions → Signed Desktop Packages → Run workflow → main → 选择平台。成功后只下载 muyu-signed-* 对应产物。正式签名和公证必须实际运行成功才算完成。签名验证不等同于实际安装、运行、音效和全局键盘监听测试。
