// 仅用于测试的模块解析钩子：将源码中的 `@/xxx` 别名映射到 src 目录，
// 使 Node 内置测试运行器（--experimental-strip-types）能直接加载源文件。
// 该文件不参与应用构建，也不引入任何运行时依赖。
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, resolve as pathResolve } from 'node:path'
import { existsSync } from 'node:fs'

const srcDir = pathResolve(dirname(fileURLToPath(import.meta.url)), '..', 'src')

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    let target = pathResolve(srcDir, specifier.slice(2))
    if (!existsSync(target) && existsSync(`${target}.ts`)) {
      target = `${target}.ts`
    }
    return { url: pathToFileURL(target).href, shortCircuit: true }
  }
  return nextResolve(specifier, context)
}
