const {Solar} = require('lunar-javascript')
const moment = require('moment')

class HolidayUtils {
  constructor() {
    // 中国法定节假日（扩展到更多年份和月份）
    this.holidays = {
      // 2024年节假日
      '2024-01-01': { name: '元旦', type: 'holiday' },
      '2024-02-09': { name: '除夕', type: 'holiday' },
      '2024-02-10': { name: '春节', type: 'holiday' },
      '2024-02-11': { name: '春节', type: 'holiday' },
      '2024-02-12': { name: '春节', type: 'holiday' },
      '2024-02-13': { name: '春节', type: 'holiday' },
      '2024-02-14': { name: '春节', type: 'holiday' },
      '2024-02-15': { name: '春节', type: 'holiday' },
      '2024-02-16': { name: '春节', type: 'holiday' },
      '2024-02-17': { name: '春节', type: 'holiday' },
      '2024-04-04': { name: '清明节', type: 'holiday' },
      '2024-04-05': { name: '清明节', type: 'holiday' },
      '2024-04-06': { name: '清明节', type: 'holiday' },
      '2024-05-01': { name: '劳动节', type: 'holiday' },
      '2024-05-02': { name: '劳动节', type: 'holiday' },
      '2024-05-03': { name: '劳动节', type: 'holiday' },
      '2024-05-04': { name: '劳动节', type: 'holiday' },
      '2024-05-05': { name: '劳动节', type: 'holiday' },
      '2024-06-08': { name: '端午节', type: 'holiday' },
      '2024-06-09': { name: '端午节', type: 'holiday' },
      '2024-06-10': { name: '端午节', type: 'holiday' },
      '2024-09-15': { name: '中秋节', type: 'holiday' },
      '2024-09-16': { name: '中秋节', type: 'holiday' },
      '2024-09-17': { name: '中秋节', type: 'holiday' },
      '2024-10-01': { name: '国庆节', type: 'holiday' },
      '2024-10-02': { name: '国庆节', type: 'holiday' },
      '2024-10-03': { name: '国庆节', type: 'holiday' },
      '2024-10-04': { name: '国庆节', type: 'holiday' },
      '2024-10-05': { name: '国庆节', type: 'holiday' },
      '2024-10-06': { name: '国庆节', type: 'holiday' },
      '2024-10-07': { name: '国庆节', type: 'holiday' },

      // 2025年节假日
      '2025-01-01': { name: '元旦', type: 'holiday' },
      '2025-01-28': { name: '春节', type: 'holiday' },
      '2025-01-29': { name: '春节', type: 'holiday' },
      '2025-01-30': { name: '春节', type: 'holiday' },
      '2025-01-31': { name: '春节', type: 'holiday' },
      '2025-02-01': { name: '春节', type: 'holiday' },
      '2025-02-02': { name: '春节', type: 'holiday' },
      '2025-02-03': { name: '春节', type: 'holiday' },
      '2025-04-04': { name: '清明节', type: 'holiday' },
      '2025-05-01': { name: '劳动节', type: 'holiday' },
      '2025-05-02': { name: '劳动节', type: 'holiday' },
      '2025-05-03': { name: '劳动节', type: 'holiday' },
      '2025-05-04': { name: '劳动节', type: 'holiday' },
      '2025-05-05': { name: '劳动节', type: 'holiday' },
      '2025-05-31': { name: '端午节', type: 'holiday' },
      '2025-06-01': { name: '端午节', type: 'holiday' },
      '2025-06-02': { name: '端午节', type: 'holiday' },
      '2025-10-01': { name: '国庆节', type: 'holiday' },
      '2025-10-02': { name: '国庆节', type: 'holiday' },
      '2025-10-03': { name: '国庆节', type: 'holiday' },
      '2025-10-04': { name: '国庆节', type: 'holiday' },
      '2025-10-05': { name: '国庆节', type: 'holiday' },
      '2025-10-06': { name: '国庆节', type: 'holiday' },
      '2025-10-07': { name: '国庆节', type: 'holiday' },
      '2025-10-08': { name: '国庆节', type: 'holiday' },

      // 2023年节假日（历史数据）
      '2023-01-01': { name: '元旦', type: 'holiday' },
      '2023-01-21': { name: '春节', type: 'holiday' },
      '2023-01-22': { name: '春节', type: 'holiday' },
      '2023-01-23': { name: '春节', type: 'holiday' },
      '2023-01-24': { name: '春节', type: 'holiday' },
      '2023-01-25': { name: '春节', type: 'holiday' },
      '2023-01-26': { name: '春节', type: 'holiday' },
      '2023-01-27': { name: '春节', type: 'holiday' },
      '2023-04-05': { name: '清明节', type: 'holiday' },
      '2023-05-01': { name: '劳动节', type: 'holiday' },
      '2023-05-02': { name: '劳动节', type: 'holiday' },
      '2023-05-03': { name: '劳动节', type: 'holiday' },
      '2023-06-22': { name: '端午节', type: 'holiday' },
      '2023-06-23': { name: '端午节', type: 'holiday' },
      '2023-06-24': { name: '端午节', type: 'holiday' },
      '2023-09-29': { name: '中秋节', type: 'holiday' },
      '2023-10-01': { name: '国庆节', type: 'holiday' },
      '2023-10-02': { name: '国庆节', type: 'holiday' },
      '2023-10-03': { name: '国庆节', type: 'holiday' },
      '2023-10-04': { name: '国庆节', type: 'holiday' },
      '2023-10-05': { name: '国庆节', type: 'holiday' },
      '2023-10-06': { name: '国庆节', type: 'holiday' }
    }

    // 调休工作日
    this.workdays = {
      // 2024年调休
      '2024-02-04': { name: '春节调休', type: 'workday' },
      '2024-02-17': { name: '春节调休', type: 'workday' },
      '2024-04-07': { name: '清明节调休', type: 'workday' },
      '2024-04-28': { name: '劳动节调休', type: 'workday' },
      '2024-05-11': { name: '劳动节调休', type: 'workday' },
      '2024-09-14': { name: '中秋节调休', type: 'workday' },
      '2024-09-29': { name: '国庆节调休', type: 'workday' },
      '2024-10-06': { name: '国庆节调休', type: 'workday' },

      // 2025年调休
      '2025-01-26': { name: '春节调休', type: 'workday' },
      '2025-02-08': { name: '春节调休', type: 'workday' },
      '2025-04-06': { name: '清明节调休', type: 'workday' },
      '2025-04-27': { name: '劳动节调休', type: 'workday' },
      '2025-05-04': { name: '劳动节调休', type: 'workday' },
      '2025-09-28': { name: '国庆节调休', type: 'workday' },
      '2025-10-11': { name: '国庆节调休', type: 'workday' }
    }
  }

  // 获取农历信息
  getLunarInfo(date) {
    try {
      const dateObj = moment(date).toDate()
      const solarDate = Solar.fromDate(dateObj)
      const lunarDate = solarDate.getLunar()

      return {
        year: lunarDate.getYear(),
        month: lunarDate.getMonth(),
        day: lunarDate.getDay(),
        isLeap: false, // lunar-javascript 库没有 isLeap 方法
        yearName: lunarDate.getYearInChinese(),
        monthName: lunarDate.getMonthInChinese(),
        dayName: lunarDate.getDayInChinese(),
        gzYear: lunarDate.getYearInGanZhi(),
        gzMonth: lunarDate.getMonthInGanZhi(),
        gzDay: lunarDate.getDayInGanZhi(),
        animal: lunarDate.getYearShengXiao()
      }
    } catch (error) {
      console.error('获取农历信息失败:', error)
      return null
    }
  }

  // 获取节假日信息
  getHolidayInfo(date) {
    const holiday = this.holidays[date]
    const workday = this.workdays[date]

    if (holiday) {
      return holiday
    }

    if (workday) {
      return workday
    }

    return null
  }

  // 判断是否为节假日
  isHoliday(date) {
    return this.holidays.hasOwnProperty(date)
  }

  // 判断是否为调休工作日
  isWorkday(date) {
    return this.workdays.hasOwnProperty(date)
  }

  // 判断是否为周末
  isWeekend(date) {
    const day = moment(date).day()
    return day === 0 || day === 6
  }

  // 判断是否为工作日（排除节假日和周末，但包含调休工作日）
  isWorkingDay(date) {
    if (this.isWorkday(date)) {
      return true
    }

    if (this.isHoliday(date) || this.isWeekend(date)) {
      return false
    }

    return true
  }

  // 获取某月的所有日期信息
  getMonthInfo(year, month) {
    const daysInMonth = moment([year, month - 1]).daysInMonth()
    const days = []

    for (let day = 1; day <= daysInMonth; day++) {
      const date = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
      const momentDate = moment(date)

      const lunarInfo = this.getLunarInfo(date)
      const holidayInfo = this.getHolidayInfo(date)

      days.push({
        date,
        day,
        weekDay: momentDate.day(),
        weekDayName: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][momentDate.day()],
        lunar: lunarInfo,
        holiday: holidayInfo,
        isWeekend: this.isWeekend(date),
        isHoliday: this.isHoliday(date),
        isWorkday: this.isWorkday(date),
        isWorkingDay: this.isWorkingDay(date)
      })
    }

    return days
  }

  // 获取农历节日
  getLunarFestivals(lunarMonth, lunarDay) {
    const lunarFestivals = {
      '1-1': '春节',
      '1-15': '元宵节',
      '2-2': '龙抬头',
      '5-5': '端午节',
      '7-7': '七夕节',
      '7-15': '中元节',
      '8-15': '中秋节',
      '9-9': '重阳节',
      '12-8': '腊八节',
      '12-30': '除夕'
    }

    const key = `${lunarMonth}-${lunarDay}`
    return lunarFestivals[key] || null
  }

  // 格式化农历显示
  formatLunarDate(lunarInfo) {
    if (!lunarInfo) return ''

    let result = `农历${lunarInfo.monthName}${lunarInfo.dayName}`

    // 检查是否为农历节日
    const festival = this.getLunarFestivals(lunarInfo.month, lunarInfo.day)
    if (festival) {
      result += ` (${festival})`
    }

    return result
  }

  // 获取日期的完整信息
  getFullDateInfo(date) {
    const momentDate = moment(date)
    const lunarInfo = this.getLunarInfo(date)
    const holidayInfo = this.getHolidayInfo(date)

    return {
      date,
      weekDay: momentDate.day(),
      weekDayName: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][momentDate.day()],
      lunar: lunarInfo,
      holiday: holidayInfo,
      lunarDisplay: this.formatLunarDate(lunarInfo),
      isWeekend: this.isWeekend(date),
      isHoliday: this.isHoliday(date),
      isWorkday: this.isWorkday(date),
      isWorkingDay: this.isWorkingDay(date),
      dayType: this.getDayType(date)
    }
  }

  // 获取日期类型
  getDayType(date) {
    if (this.isHoliday(date)) return 'holiday'
    if (this.isWorkday(date)) return 'workday'
    if (this.isWeekend(date)) return 'weekend'
    return 'normal'
  }

  // 添加自定义节假日
  addHoliday(date, name, type = 'holiday') {
    this.holidays[date] = { name, type }
  }

  // 添加自定义调休日
  addWorkday(date, name) {
    this.workdays[date] = { name, type: 'workday' }
  }

  // 移除节假日
  removeHoliday(date) {
    delete this.holidays[date]
  }

  // 移除调休日
  removeWorkday(date) {
    delete this.workdays[date]
  }
}

module.exports = HolidayUtils