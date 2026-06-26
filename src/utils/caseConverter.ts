import { camelCase, snakeCase, isArray, isObject, transform } from 'lodash-es'

// 需要排除遞迴轉換的欄位名稱
// extraData/extra_data 內的 key 必須保持原樣（與 fieldKey 對應），不能被轉換為 camelCase/snakeCase
const EXCLUDED_KEYS = ['extraData', 'extra_data', 'afterData', 'after_data', 'beforeData', 'before_data']

function createCaseConverter(converter: (key: string) => string) {
  const convert = (obj: any): any => {
    if (!isObject(obj)) {
      return obj
    }

    if (isArray(obj)) {
      return obj.map((item) => convert(item))
    }

    return transform(obj, (result: Record<string, any>, value: any, key: string) => {
      const newKey = converter(key)
      
      // 如果是排除的 key，則直接賦值，不進行遞迴轉換
      if (EXCLUDED_KEYS.includes(newKey) || EXCLUDED_KEYS.includes(key)) {
        result[newKey] = value
      } else {
        result[newKey] = isObject(value) ? convert(value) : value
      }
    })
  }

  return convert
}

export const snakeToCamel = createCaseConverter(camelCase)
export const camelToSnake = createCaseConverter(snakeCase)

/**
 * 移除物件中的空字串欄位
 * 用於傳送資料到後端 API 時，避免空字串導致後端反序列化錯誤（特別是列舉型態）
 */
export function removeEmptyStrings(obj: any): any {
  if (!isObject(obj)) {
    return obj
  }

  return transform(obj, (result: Record<string, any>, value: any, key: string) => {
    // 跳過空字串 - 不加入到結果中
    if (value === '') {
      return
    }

    // 遞迴處理陣列和巢狀物件
    if (isArray(value)) {
      result[key] = value.map((item) => removeEmptyStrings(item))
    } else if (isObject(value)) {
      result[key] = removeEmptyStrings(value)
    } else {
      result[key] = value
    }
  })
}
