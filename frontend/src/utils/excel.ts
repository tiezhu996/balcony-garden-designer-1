import * as XLSX from 'xlsx'
import type { ShoppingListItem } from '@/types'

export function exportShoppingList(items: ShoppingListItem[]): void {
  const data = items.map(item => ({
    '物品名称': item.name,
    '类型': item.type,
    '规格': item.specification,
    '数量': item.quantity,
    '单价(元)': item.price,
    '总价(元)': item.totalPrice,
    '单件重量(kg)': item.unitWeight,
    '合计重量(kg)': item.totalWeight
  }))

  const totalRow = {
    '物品名称': '合计',
    '类型': '',
    '规格': '',
    '数量': items.reduce((sum, item) => sum + item.quantity, 0),
    '单价(元)': '',
    '总价(元)': items.reduce((sum, item) => sum + item.totalPrice, 0),
    '单件重量(kg)': '',
    '合计重量(kg)': Math.round(items.reduce((sum, item) => sum + item.totalWeight, 0) * 10) / 10
  }

  data.push(totalRow as any)

  const ws = XLSX.utils.json_to_sheet(data)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '采购清单')

  const colWidths = [
    { wch: 15 },
    { wch: 10 },
    { wch: 25 },
    { wch: 8 },
    { wch: 10 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 }
  ]
  ws['!cols'] = colWidths

  const fileName = `采购清单_${new Date().toISOString().split('T')[0]}.xlsx`
  XLSX.writeFile(wb, fileName)
}
