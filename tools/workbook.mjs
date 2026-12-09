import fs from 'node:fs/promises';
import {Workbook,SpreadsheetFile} from '@oai/artifact-tool';
const book=Workbook.create(),sheets=JSON.parse(await fs.readFile(process.argv[2],'utf8'));
let index=0;
for(const [name,values] of Object.entries(sheets)){
 const sh=book.worksheets.add(name),n=values.length,m=values[0].length;
 const r=sh.getRangeByIndexes(0,0,n,m); r.values=values; r.format.wrapText=true;
 r.format.rowHeight=n>40?68:28;
 sh.freezePanes.freezeRows(1);sh.tables.add(r.address.split('!').pop(),true,'Table'+(++index));
 for(let i=0;i<m;i++){let widths=m===26?[13,9,7,6,25,10,14,36,6,9,12,65,35,35,35,35,8,54,42,42,42,42,52,25,9,19]:null;
 sh.getRangeByIndexes(0,i,n,1).format.columnWidth=widths?widths[i]:Math.min(84,Math.max(12,...values.map(v=>String(v[i]??'').length*1.25)));}
 sh.getRangeByIndexes(0,0,1,m).format.rowHeight=26;
}
await (await SpreadsheetFile.exportXlsx(book)).save(process.argv[3]);
