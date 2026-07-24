import * as XLSX from 'xlsx'
import type { ShoppingListItem } from '@/types'

export function exportShoppingList(items: ShoppingListItem[]): void {
  const data = items.map(item => ({
    '物品名称': item.name,
    '类型': item.type,
    '规格': item.specification,
    '数量': item.quantity,
    '单重(kg)': item.unitWeight,
    '总重(kg)': item.totalWeight,
    '单价(元)': item.price,
    '总价(元)': item.totalPrice
  }))

  const totalQty = items.reduce((sum, item) => sum + item.quantity, 0)
  const totalWeight = items.reduce((sum, item) => sum + item.totalWeight, 0)
  const totalPrice = items.reduce((sum, item) => sum + item.totalPrice, 0)

  const totalRow = {
    '物品名称': '合计',
    '类型': '',
    '规格': '',
    '数量': totalQty,
    '单重(kg)': '',
    '总重(kg)': Math.round(totalWeight * 100) / 100,
    '单价(元)': '',
    '总价(元)': totalPrice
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
    { wch: 10 },
    { wch: 10 },
    { wch: 12 }
  ]
  ws['!cols'] = colWidths

  const fileName = `采购清单_${new Date().toISOString().split('T')[0]}.xlsx`
  XLSX.writeFile(wb, fileName)
}
