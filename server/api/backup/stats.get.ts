import { defineEventHandler } from 'h3'
import { getDbStats } from '~/server/utils/db'

export default defineEventHandler(async () => {
  return {
    success: true,
    stats: getDbStats()
  }
})
