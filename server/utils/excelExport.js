const ExcelJS = require('exceljs');
const moment = require('moment');
const getDatabase = require('../database');

class ExcelExport {
  constructor() {
    this.db = getDatabase();
  }

  async exportMonthRoster(year, month) {
    try {
      console.log(`开始导出${year}年${month}月排班表`);
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet(`${year}年${month}月排班表`);

      // 获取该月的所有日期
      const daysInMonth = new Date(year, month, 0).getDate();
      const monthStr = month.toString().padStart(2, '0');
      const startDate = `${year}-${monthStr}-01`;
      const endDate = `${year}-${monthStr}-${daysInMonth.toString().padStart(2, '0')}`;
      console.log(`查询日期范围: ${startDate} 到 ${endDate}`);

      // 获取排班数据，按照新格式要求
      const roster = await this.db.query(`
        SELECT
          p.department,
          r.date,
          p.position,
          p.employee_id,
          p.name,
          p.contact_phone,
          s.name as shift_name,
          s.start_time,
          s.end_time
        FROM roster r
        JOIN personnel p ON r.personnel_id = p.id
        JOIN shifts s ON r.shift_id = s.id
        WHERE r.date BETWEEN ? AND ?
        ORDER BY p.department, r.date, s.start_time, p.name
      `, [startDate, endDate]);

      console.log(`查询到 ${roster.length} 条排班记录`);
      console.log('第一条记录:', roster[0]);

      // 设置表头（按用户要求）
      const headers = ['所属基地', '值班日期', '值班级别', '员工号', '姓名（选填）', '联系方式（选填）'];
      worksheet.addRow(headers);
      console.log('已添加表头');

      // 设置表头样式
      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      // 添加排班数据
      let rowCount = 0;
      roster.forEach(item => {
        const rowData = [
          '广州总部',        // 所属基地：固定为"广州总部"
          item.date.replace(/-/g, '/'),  // 将日期格式从 YYYY-MM-DD 改为 YYYY/MM/DD
          '乘务部值班',     // 值班级别：固定为"乘务部值班"
          item.employee_id || '无',
          item.name,
          item.contact_phone || '无'
        ];
        worksheet.addRow(rowData);
        rowCount++;
      });

      // 如果没有排班数据，添加一行提示
      if (roster.length === 0) {
        worksheet.addRow(['暂无排班数据', '', '', '', '', '']);
      }

      console.log(`总共添加了 ${rowCount + 1} 行数据（包含表头）`);

      // 设置列宽
      worksheet.columns = [
        { width: 20 }, // 所属基地
        { width: 15 }, // 值班日期
        { width: 25 }, // 值班级别
        { width: 15 }, // 员工号
        { width: 15 }, // 姓名（选填）
        { width: 18 }  // 联系方式（选填）
      ];

      // 添加边框
      worksheet.eachRow((row, rowNumber) => {
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        });
      });

      console.log('开始生成Excel文件');
      // 生成Excel文件
      const buffer = await workbook.xlsx.writeBuffer();
      console.log(`Excel文件生成成功，大小: ${buffer.length} 字节`);
      return buffer;
    } catch (error) {
      console.error('导出Excel失败:', error);
      throw error;
    }
  }

  async exportPersonnelList() {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('人员名单');

      // 获取人员数据
      const personnel = await this.db.query(`
        SELECT p.name, p.department, p.phone,
               COUNT(r.id) as total_shifts
        FROM personnel p
        LEFT JOIN roster r ON p.id = r.personnel_id
        GROUP BY p.id
        ORDER BY p.name
      `);

      // 设置表头
      worksheet.addRow(['姓名', '部门', '岗位', '联系电话', '总值班次数']);

      // 设置表头样式
      const headerRow = worksheet.getRow(1);
      headerRow.font = { bold: true };
      headerRow.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE0E0E0' }
      };

      // 添加数据
      personnel.forEach(person => {
        worksheet.addRow([
          person.name,
          person.department || '无',
          person.position || '无',
          person.phone || '无',
          person.total_shifts || 0
        ]);
      });

      // 设置列宽
      worksheet.columns = [
        { width: 15 }, // 姓名
        { width: 20 }, // 部门
        { width: 15 }, // 岗位
        { width: 15 }, // 联系电话
        { width: 12 }  // 总值班次数
      ];

      // 添加边框
      worksheet.eachRow((row, rowNumber) => {
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        });
      });

      // 生成Excel文件
      const buffer = await workbook.xlsx.writeBuffer();
      return buffer;
    } catch (error) {
      console.error('导出人员名单失败:', error);
      throw error;
    }
  }
}

module.exports = ExcelExport;