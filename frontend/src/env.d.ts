/// <reference types="vite/client" />

declare module 'fabric' {
  // fabric v5 通过具名 `fabric` 导出暴露全部类（Canvas/Rect/Line/Text/Group 等）
  export const fabric: any
}
declare module 'element-plus/dist/locale/zh-cn.mjs'
