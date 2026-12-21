/* สรุปก่อนเริ่มงาน เล่ม 1 · หน้า 16 ไลน์ผลิต จาก SMT ถึงทดสอบทั้งเครื่อง (+ หน้า 20 structural/functional)
   Facts: TestBench/handbook/summary/p16_line.py, p20_structural.py */
{
const ST = [
  {id: 'smt', n: 'SMT', sub: 'วางชิ้นแล้วบัดกรี', k: 'o', kn: 'ต้นทาง', act: 'วางชิ้นแล้วเข้าเตา reflow',
    how: 'ปาดครีมบัดกรีผ่านแผ่นฉลุ แล้วให้ SPI (เครื่องตรวจครีมบัดกรี) ตรวจ จากนั้นหุ่นยนต์หยิบชิ้นจาก feeder (รางป้อนชิ้น) มาวาง แล้วส่งเข้าเตา reflow ให้ครีมละลายยึดขาชิ้นไว้',
    good: 'สถานีนี้ไม่ได้ทดสอบอะไร แต่เป็น **ต้นเหตุของของเสียที่พบบ่อย**', miss: 'ถ้า ICT แจ้งว่าชิ้นหายที่จุดเดิมซ้ำหลายแผ่น ต้นเหตุอาจอยู่ที่ SMT ไม่ใช่ที่เครื่องทดสอบ'},
  {id: 'aoi', n: 'AOI', sub: 'กล้องตรวจผิวบอร์ด', k: 's', kn: 'structural', act: 'ถ่ายภาพแล้วเทียบกับแบบ',
    how: 'กล้องถ่ายภาพผิวบอร์ดแล้วเทียบกับแบบบอร์ด โดยไม่สัมผัสบอร์ดเลย', good: 'ชิ้นหาย ชิ้นเอียง ชิ้นตั้งขึ้นข้างเดียว (tombstone) ชิ้นกลับขั้ว ตะกั่วน้อยหรือมากเกินไป และตะกั่วเชื่อมขาติดกัน', miss: 'ดู **ค่าของชิ้น** ไม่ได้ และมองไม่เห็นขาที่อยู่ใต้ชิป BGA'},
  {id: 'xray', n: 'X-ray', sub: 'ส่องใต้ชิป BGA', k: 's', kn: 'structural', act: 'ส่องลูกบัดกรีใต้ BGA',
    how: 'รังสีเอกซ์ส่องทะลุชิ้นส่วนลงไปจนเห็นลูกบัดกรี ลูกที่ดีต้องกลม ขนาดเท่ากัน และห่างกันเท่า ๆ กัน', good: 'ลูกบัดกรีใต้ BGA ที่ลัดกัน หายไป เล็กผิดขนาด หรือมีโพรงอากาศข้างใน (void)', miss: 'ดูค่าของชิ้นไม่ได้ และภาพที่ดูปกติ **ยังไม่ได้ยืนยันว่าขาต่อถึงกันจริง** เช่นกรณี head-in-pillow ที่ลูกบัดกรีแค่วางแตะกันแต่ไม่หลอมติด'},
  {id: 'ict', n: 'ICT', sub: 'ใช้เข็มวัดชิ้นส่วน', k: 's', kn: 'structural', act: 'กดบอร์ดให้เข็มแตะ test pad',
    how: 'กดบอร์ดลงบน fixture (แท่นเข็ม) ให้เข็มแตะ test pad (จุดทองแดงที่เตรียมไว้ให้วัด) ส่วนใหญ่จะวัดตอนที่ยังไม่จ่ายไฟให้บอร์ด', good: 'ขาลอย ขาลัด ค่า R และ C ขั้วของไดโอดและทรานซิสเตอร์ และชี้ได้ถึงตัวชิ้น เช่น R27', miss: 'วัดจุดที่ **ไม่มี test pad** ไม่ได้'},
  {id: 'jtag', n: 'JTAG', sub: 'ชิปตรวจขากันเอง', k: 's', kn: 'structural', act: 'ชิปส่งสัญญาณ แล้วอ่านอีกฝั่ง',
    how: 'ใช้ boundary scan สั่งให้ชิปส่งสัญญาณออกที่ขาของตัวเอง แล้วอ่านค่าที่ขาอีกฝั่ง ต้องมีไฟล์ BSDL ของชิป (บอกว่าแต่ละขาทำอะไร) คู่กับ netlist ของบอร์ด (บอกว่าขาไหนต่อกับอะไร)', good: 'เส้นที่ขาดหรือลัดในจุดที่เข็มแตะไม่ถึง เช่นขาใต้ BGA', miss: 'ตรวจเส้นที่ **ไม่ได้ต่อผ่านชิปที่รองรับ JTAG** ไม่ได้'},
  {id: 'prog', n: 'ลงโปรแกรม', sub: 'ลง flash, CPLD, FRU', k: 'o', kn: 'ลงข้อมูล', act: 'ขอเลขจาก MES เขียนแล้วอ่านกลับ',
    how: 'ลงโปรแกรมใน flash และ CPLD แล้วเขียนข้อมูลประจำบอร์ด (FRU) ลงใน EEPROM เช่น serial, part number, MAC โดยขอเลขจากระบบ MES มาเขียน แล้วอ่านกลับมาเทียบทุกช่อง ผลแต่ละขั้นดูได้ทาง console ที่ตั้งค่า `115200 8N1`', good: 'ข้อมูลที่เขียนเพี้ยน อ่านกลับแล้วไม่ตรง หรือค่า CRC (ตัวเลขตรวจความถูกต้องของข้อมูล) ไม่ตรง', miss: 'สถานีนี้ไม่ได้ตรวจชิ้นส่วน และหลายโรงงานก็ลงโปรแกรมที่สถานี FCT แทน'},
  {id: 'fct', n: 'FCT', sub: 'จ่ายไฟให้ทำงานจริง', k: 'f', kn: 'functional', act: 'จ่ายไฟ วัดราง แล้วลองบูต',
    how: 'จ่ายไฟให้บอร์ด วัดแรงดันของแต่ละรางไฟ คุยกับชิปผ่าน I2C และ PMBus แล้วดูว่าบูตได้ไหม ถ้า fail ให้อ่าน log ว่าตกที่ขั้นไหน', good: 'รางไฟถูกต้องไหม ชิปตอบไหม และบอร์ดบูตได้ไหม', miss: '**ชี้ชิ้นที่เสียได้ไม่ตรง** เช่น ถ้า C กรองไฟหายไปหนึ่งตัว บอร์ดก็ยังบูตได้'},
  {id: 'burn', n: 'burn-in', sub: 'อบร้อนเป็นเวลานาน', k: 'f', kn: 'functional', act: 'อบร้อนพร้อมให้ทำงานจริง',
    how: 'เปิดเครื่องให้ทำงานจริงต่อเนื่องเป็นเวลานาน มักอยู่ในอุณหภูมิที่ร้อนกว่าปกติ ชิปกับบอร์ดขยายตัวไม่เท่ากัน จุดที่อ่อนจึงแสดงอาการออกมา', good: 'ชิ้นที่พังเร็วกว่าปกติ (ช่วงต้นของ bathtub curve คือกราฟอัตราเสียรูปอ่างอาบน้ำ)', miss: 'บอกได้แค่อาการ ต้องอาศัยสถานีอื่นช่วยชี้สาเหตุ'},
  {id: 'sys', n: 'ทั้งเครื่อง', sub: 'PSU, พัดลม, BMC, พอร์ต', k: 'f', kn: 'functional', act: 'ส่งข้อมูลทุกพอร์ตผ่าน loopback',
    how: 'ประกอบเป็นเครื่องเต็มแล้วตรวจ PSU (ชุดจ่ายไฟ) พัดลม และอุณหภูมิผ่าน BMC (ชิปที่ดูแลสถานะเครื่อง) จากนั้นส่งข้อมูลทุกพอร์ตผ่าน loopback (สายที่วนกลับเข้าเครื่อง) แล้วนับ bit ที่ผิด (BER)', good: 'พอร์ตทำงานได้ที่ความเร็วจริงไหม และมี lane (ช่องสัญญาณย่อย) ไหนที่อ่อน', miss: 'ของเสียที่ยังไม่แสดงอาการ'},
  {id: 'qa', n: 'Hi-pot QA', sub: 'ตรวจสุดท้ายแล้วแพ็ก', k: 'o', kn: 'ปิดงาน', act: 'เช็กผลใน MES ให้ครบแล้วแพ็ก',
    how: 'ทดสอบด้วยไฟแรงสูง (Hi-pot) ให้ QA ตรวจ แล้วจึงแพ็ก', good: 'ผลใน MES ต้องครบทุกสถานี', miss: 'ถ้าผลไม่ครบ ปกติระบบจะกันเครื่องไว้ไม่ให้แพ็ก'}
];
// ตาราง "ของเสียแบบไหน สถานีไหนจับ" ● จับได้ดี ○ บางกรณี คอลัมน์ AOI X-ray ICT JTAG FCT BER(ทั้งเครื่อง) burn-in
const COLS = ['aoi', 'xray', 'ict', 'jtag', 'fct', 'sys', 'burn'];
const COLN = ['AOI', 'X-ray', 'ICT', 'JTAG', 'FCT', 'BER', 'burn-in'];
const DEF = [
  ['ไม่มีของเสีย', '       '], ['ชิ้นส่วนหาย', '●○●○○  '], ['ชิ้นกลับขั้ว', '● ○ ○  '], ['ค่าชิ้นผิด', '  ● ○  '],
  ['ขาลัด (มองเห็นได้)', '●●●○○  '], ['ขาขาดหรือขาลอย', '○○●●○  '], ['ขาลัดใต้ BGA', ' ●○●○  '], ['ขาขาดใต้ BGA', ' ○ ●○  '],
  ['ไม่บูตหรือชิปไม่ตอบ', '   ○●  '], ['lane อ่อน', '    ○●○'], ['เสียเมื่อร้อนหรือใช้นาน', '     ○●']
];
const STEPS = [
  {t: 'ตรวจด้วยภาพ', st: [0, 1, 2],
    say: ['บอร์ดเปล่าเริ่มต้นที่ `SMT` ซึ่งเป็นเครื่องที่วางชิ้นส่วนเล็ก ๆ ลงบนบอร์ด แล้วส่งเข้าเตาเพื่อบัดกรีให้ติด', 'ดูบอร์ดที่วิ่งไปตามสายพาน มันจะหยุดทีละสถานี และตาราง MES จะจดผลไว้ทุกครั้ง MES คือระบบที่บันทึกว่าบอร์ดแต่ละแผ่นผ่านสถานีไหนมาแล้ว', 'สถานีถัดไปคือ `AOI` เป็นกล้องที่ถ่ายรูปผิวบอร์ดแล้วเทียบกับแบบ ถ้าชิ้นไหนหาย เอียง หรือกลับขั้ว กล้องจะเห็นทันที', 'แต่กล้องบอกไม่ได้ว่าตัวต้านทานมีค่ากี่โอห์ม และมองไม่เห็นขาที่ซ่อนอยู่ใต้ชิป', 'ชิปแบบ BGA มีลูกบัดกรีเล็ก ๆ เรียงอยู่ใต้ตัวชิป สถานี `X-ray` จึงส่องทะลุลงไปดูว่าลูกบัดกรีกลมและขนาดเท่ากันไหม', 'ทั้งสองสถานีนี้ไม่แตะบอร์ดและไม่จ่ายไฟ เป็นการตรวจว่าประกอบถูกหรือเปล่า เราเรียกการตรวจแบบนี้ว่า structural', 'สิ่งที่ต้องจำคือ ภาพที่ดูปกติยังไม่ได้ยืนยันว่าไฟฟ้าวิ่งถึงกันจริง ต้องมีสถานีที่วัดทางไฟฟ้ามายืนยันอีกครั้ง'],
    p: 'บอร์ดถูกประกอบที่ `SMT` แล้วถูกตรวจด้วยภาพก่อน `AOI` (เครื่องตรวจด้วยกล้อง) ถ่ายภาพแล้วเทียบกับแบบ ส่วน `X-ray` ส่องลูกบัดกรีใต้ชิป BGA ที่กล้องมองไม่เห็น ทั้งสองเครื่อง **ไม่สัมผัสบอร์ดและไม่จ่ายไฟ**',
    photos: [{f: 'smt_pick_place.jpg', t: 'ข้างในเครื่อง SMT: หัวหยิบชิ้นวิ่งบนราง หยิบชิ้นจาก feeder แถวล่างที่มีเลขช่องกำกับมาวางบนบอร์ด'}, {f: 'xray_bga_joint.jpg', t: 'ภาพ X-ray ใต้ชิป BGA จุดสีเทาแต่ละจุดคือลูกบัดกรีหนึ่งลูก ลูกที่ดีต้องกลม ขนาดเท่ากัน และห่างเท่ากัน'}],
    kv: [['คำถามของช่วงนี้', 'ประกอบถูกไหม (structural)'], ['AOI เห็น', 'ชิ้นหาย เอียง กลับขั้ว ขาเชื่อมติดกัน'], ['AOI ไม่เห็น', 'ค่าของชิ้น และขาใต้ BGA'], ['X-ray', 'ลูกที่ดีต้องกลม เท่ากัน ห่างเท่ากัน']],
    mis: ['AOI แจ้งผิด (false call) บ่อย คนตรวจเลยกดยืนยันผ่านเร็วเกินไป จน **ของเสียจริงหลุดไปด้วย**', 'ภาพ X-ray ที่ดูปกติยังไม่ได้ยืนยันว่าขาต่อถึงกันจริง ต้องให้ JTAG หรือ FCT ตรวจยืนยันอีกครั้ง'],
    q: {q: 'ชิ้นส่วนแบบไหนที่ AOI มองไม่เห็น', o: ['ตัวต้านทานที่กลับด้าน', 'ลูกบัดกรีใต้ชิป BGA', 'ชิ้นที่หายไปจากบอร์ด'], a: 1, w: 'กล้องเห็นแค่ขาที่โผล่ออกมาข้างชิป แต่ลูกบัดกรีอยู่ใต้ตัวชิป จึงต้องใช้ X-ray หรือ JTAG ตรวจ'}},
  {t: 'วัดด้วยเข็มและ JTAG', st: [3, 4],
    say: ['ตอนนี้บอร์ดวิ่งมาถึงสถานี `ICT` ดูเครื่องที่มีแผ่นกดอยู่ด้านบน', 'เครื่องนี้กดบอร์ดลงบนแท่นที่มีเข็มเล็ก ๆ จำนวนมาก เรียกว่า fixture เข็มแต่ละเล่มจะแตะจุดทองแดงบนบอร์ดที่เรียกว่า test pad', 'จากนั้นเครื่องจะวัดชิ้นส่วนทีละตัว และส่วนใหญ่วัดตอนที่ยังไม่ได้จ่ายไฟให้บอร์ด', 'ข้อดีคือมันชี้ได้ตรงตัว เช่น ถ้าตัวต้านทาน R27 ค่าผิด หน้าจอจะบอกชื่อ R27 มาเลย ช่างก็ไปซ่อมตัวนั้นได้ทันที', 'แต่บางเส้นไม่มี test pad ให้เข็มแตะ เช่นขาที่อยู่ใต้ชิป BGA ตรงนี้เราใช้ `JTAG` แทน', 'JTAG คือการสั่งให้ชิปส่งสัญญาณออกที่ขาของมันเอง แล้วอ่านที่ขาอีกฝั่งว่าสัญญาณมาถึงไหม ถ้าไม่มาถึงแปลว่าเส้นนั้นขาด', 'จำไว้ว่าถ้าบอร์ด fail ที่ ICT ให้หาสาเหตุจากผล ICT ก่อน อย่าเพิ่งส่งต่อไปสถานีถัดไป'],
    p: '`ICT` (การวัดชิ้นส่วนบนบอร์ดทีละตัว) กดบอร์ดลงบน fixture ให้เข็มแตะ test pad แล้ววัดชิ้นส่วนทีละตัว ส่วนใหญ่วัดตอนที่ **ยังไม่จ่ายไฟเลี้ยง** ถ้าเส้นไหนไม่มี test pad ก็ให้ `JTAG` ช่วย โดยสั่งชิปส่งสัญญาณออกขาตัวเองแล้วอ่านที่ขาอีกฝั่ง',
    photos: [{f: 'pogo_pins.jpg', t: 'เข็มสปริง (pogo pin) แบบที่เรียงอยู่บนแท่น fixture ปลายเข็มยุบได้เมื่อบอร์ดถูกกดลงมา'}, {f: 'jtag_header.jpg', t: 'ดูหัวต่อ JTAG1 มุมซ้ายล่าง เป็นขาเรียงสองแถวที่ใช้ต่อเครื่อง JTAG เข้ากับบอร์ด'}],
    kv: [['ICT จับได้', 'ขาลอย ขาลัด ค่า R และ C ขั้วไดโอด'], ['ICT ชี้ได้', 'ถึงตัวชิ้น เช่น R27'], ['JTAG จับได้', 'ขาขาดหรือลัดใต้ BGA'], ['JTAG ต้องมี', 'ไฟล์ BSDL ของชิป และ netlist']],
    mis: ['บอร์ด fail ที่ ICT แล้วส่งไปรัน FCT ต่อ ทำให้ **หาสาเหตุยากขึ้น** เพราะ FCT ชี้ชิ้นที่เสียไม่ได้', 'บอร์ด fail ที่จุดเดิมซ้ำหลายแผ่น แต่ไม่มีใครส่งข้อมูลกลับไปให้ทีม SMT แก้'],
    q: {q: 'บอร์ด fail ที่ ICT ควรทำอะไรต่อ', o: ['ส่งไป FCT ดูว่าทำงานไหม', 'หาสาเหตุจากผล ICT ก่อน', 'รันซ้ำจนผ่าน'], a: 1, w: 'ICT ชี้ได้ถึงตัวชิ้นและเส้นที่เสีย ถ้าส่งต่อไป FCT จะเห็นแค่อาการ ทำให้หาสาเหตุยากขึ้น'}},
  {t: 'ลงโปรแกรมแล้วจ่ายไฟ', st: [5, 6],
    say: ['บอร์ดที่ผ่านการตรวจโครงสร้างแล้วจะมาถึงสถานีลงโปรแกรม', 'ตรงนี้เราเขียนโปรแกรมลงชิปหน่วยความจำ flash และชิป CPLD แล้วเขียนข้อมูลประจำบอร์ดที่เรียกว่า FRU เช่นเลขซีเรียลและเลข MAC', 'ดูป้ายข้อความเหนือเครื่อง เลขเหล่านี้ขอมาจาก MES แล้วเขียนลงไป จากนั้นอ่านกลับมาเทียบทุกช่อง ถ้าไม่ตรงแม้แต่ตัวเดียวก็ถือว่าไม่ผ่าน', 'ระหว่างนี้เราดูข้อความจากบอร์ดผ่านสาย console ที่ตั้งความเร็วไว้ 115200 บิตต่อวินาที', 'ต่อมาบอร์ดวิ่งไปที่ `FCT` สถานีนี้จ่ายไฟจริง วัดแรงดันของแต่ละรางไฟ คุยกับชิปผ่าน I2C และ PMBus แล้วดูว่าบอร์ดบูตขึ้นไหม', 'การทดสอบแบบนี้เรียกว่า functional คือถามว่าบอร์ดทำงานได้ไหม ไม่ได้ถามว่าประกอบถูกทุกชิ้นหรือเปล่า', 'ตัวอย่างเช่น ถ้าตัวเก็บประจุกรองไฟหายไปหนึ่งตัว บอร์ดก็ยังบูตได้และผ่าน FCT ได้ นี่คือเหตุผลที่ต้องมีการตรวจโครงสร้างก่อนหน้า', 'และเมื่อ FCT fail ห้ามไปแก้ limit เองเด็ดขาด'],
    p: 'ขั้นนี้ลงโปรแกรมใน flash และ CPLD แล้วเขียนข้อมูลประจำบอร์ด (FRU เช่น serial, part number, MAC) โดยขอเลขจาก MES มาเขียน แล้ว **อ่านกลับ** มาเทียบทุกช่อง จากนั้น `FCT` (การทดสอบว่าบอร์ดทำงานได้) จะจ่ายไฟจริง วัดแต่ละรางไฟ ถามชิปผ่าน I2C และ PMBus แล้วดูว่าบูตได้ไหม',
    photos: [{f: 'spi_flash_soic8.jpg', t: 'ชิป flash แบบ 8 ขา (Winbond 25Q80) ที่สถานีลงโปรแกรมเขียนข้อมูลลงไป จุดกลมมุมซ้ายล่างคือขา 1'}],
    kv: [['คำถามของช่วงนี้', 'ทำงานได้ไหม (functional)'], ['ค่า console', '`115200 8N1`'], ['FCT บอกได้', 'อาการ และขั้นที่ตก'], ['FCT บอกไม่ได้', 'ว่าชิ้นไหนเสีย']],
    mis: ['ผ่าน FCT แล้วคิดว่าบอร์ดดีหมด ทั้งที่ C กรองไฟหายไปตัวหนึ่ง **บอร์ดก็ยังบูตได้**', 'เขียน FRU ซ้ำหรือแก้ serial เอง ทำให้เครื่องไปถึงลูกค้าพร้อมข้อมูลที่ผิด', 'เมื่อ FCT fail แล้วไปแก้ limit เอง **ห้ามทำเด็ดขาด**'],
    q: {q: 'บอร์ดผ่าน FCT แปลว่าไม่มีของเสียใช่ไหม', o: ['ใช่ เพราะบูตได้แล้ว', 'ไม่ใช่ เพราะชิ้นบางตัวหาย บอร์ดก็ยังบูตได้', 'ใช่ ถ้าวัดรางไฟครบ'], a: 1, w: 'functional test ผ่านได้ทั้งที่ชิ้นบางตัวค่าผิดหรือหายไป เพราะวงจรยังพอทำงานได้ จึงต้องมี structural test ด้วย'}},
  {t: 'อบร้อน ทดสอบทั้งเครื่อง แล้วแพ็ก', st: [7, 8, 9],
    say: ['ช่วงสุดท้ายเริ่มที่ตู้ `burn-in` ดูตู้สูงที่บอร์ดเข้าไปอยู่ข้างใน', 'ในตู้นี้เครื่องถูกเปิดให้ทำงานจริงต่อเนื่องเป็นเวลานาน และมักร้อนกว่าปกติ', 'ความร้อนทำให้ชิปกับบอร์ดขยายตัวไม่เท่ากัน จุดที่อ่อนจึงแสดงอาการออกมาในโรงงาน แทนที่จะไปพังที่ลูกค้า', 'ถัดไปคือการทดสอบทั้งเครื่อง เราตรวจ PSU ซึ่งเป็นชุดจ่ายไฟ ตรวจพัดลม และอ่านอุณหภูมิผ่านชิป BMC', 'จากนั้นส่งข้อมูลทุกพอร์ตผ่านสายที่วนกลับเข้าเครื่อง แล้วนับว่ามีบิตผิดกี่บิต ค่านี้เรียกว่า BER', 'สถานีสุดท้ายทดสอบด้วยไฟแรงสูงที่เรียกว่า Hi-pot ให้ QA ตรวจ แล้วเช็กใน MES ว่าผลครบทุกสถานีก่อนแพ็ก', 'ดูตาราง MES ตอนนี้มีผลครบทุกแถวแล้ว ถ้าขาดแถวไหนไป ระบบจะไม่ยอมให้แพ็ก', 'จำไว้ว่าบอร์ดที่ตกใน burn-in แล้วพักให้เย็นจนรันซ้ำผ่าน ยังไม่ถือว่าดี เพราะจุดอ่อนยังอยู่'],
    p: '`burn-in` คือการอบร้อนพร้อมให้เครื่อง **ทำงานจริง** เป็นเวลานาน เพื่อให้ชิ้นที่อ่อนพังในโรงงาน ไม่ใช่ไปพังที่ลูกค้า จากนั้นทดสอบ `ทั้งเครื่อง` โดยส่งข้อมูลทุกพอร์ตผ่าน loopback แล้วนับ bit ที่ผิด สุดท้ายผลทุกสถานีต้องครบใน `MES` (ระบบบันทึกการผลิต) จึงจะแพ็กได้',
    photos: [{f: 'fan_module.jpg', t: 'ตอนทดสอบทั้งเครื่อง พัดลมแต่ละตัวมีมือจับสีฟ้าและเลขช่อง BMC อ่านรอบของแต่ละตัว'}, {f: 'psu_module_pulled.jpg', t: 'PSU ของเครื่องที่ถอดออกมา ป้ายบอกไฟขาออก 12 V และตารางไฟ LED ว่าเขียวคือปกติ ส้มกะพริบคือเสีย'}],
    kv: [['burn-in จับได้', 'ของที่เสียเมื่อร้อนหรือใช้นาน'], ['ทดสอบทั้งเครื่อง', 'PSU พัดลม BMC และทุกพอร์ต'], ['MES', 'ผูกผลทุกสถานีไว้กับเลขซีเรียล'], ['wrong route', 'ระบบแจ้งว่าบอร์ดมาผิดลำดับ ห้ามข้ามสถานี']],
    mis: ['บอร์ดตกในตู้ burn-in แล้วพักให้เย็นก่อนรันซ้ำจนผ่าน แต่ **ผ่านตอนเย็นไม่ได้แปลว่าบอร์ดดี**', 'MES ขึ้น wrong route แล้วหาทางข้ามสถานี แทนที่จะไปดูประวัติของบอร์ด'],
    q: {q: 'บอร์ดตกใน burn-in พอพักให้เย็นแล้วรันซ้ำผ่าน ถือว่าดีไหม', o: ['ดี เพราะผ่านแล้วส่งต่อได้', 'ยังไม่ดี เพราะผ่านตอนเย็นไม่ได้แปลว่าดี', 'ดี ถ้าผ่านสองรอบ'], a: 1, w: 'burn-in ตั้งใจให้ร้อนเพื่อเร่งให้จุดอ่อนแสดงอาการ พอเย็นลงอาการอาจหายไป แต่จุดอ่อนยังอยู่'}}
];

/* ---------- scene ---------- */
let I, pick = 3, def = 7, mesN = 0;
const BEND = 20.5, ROWB = 10, XS = [1.5, 5.5, 9.5, 13.5, 17.5];
const pos = i => i < 5 ? {x: XS[i], my: -2.7, d: XS[i] + 0.5} : {x: XS[9 - i], my: ROWB - 2.9, d: (BEND + 0.5) + ROWB + (BEND - XS[9 - i])};
const at = d => d <= BEND + 0.5 ? [d - 0.5, 0] : d <= BEND + 0.5 + ROWB ? [BEND, d - (BEND + 0.5)] : [BEND - (d - (BEND + 0.5 + ROWB)), ROWB];
const HZ = {smt: 2.1, aoi: 2.2, xray: 2.4, ict: 2.5, jtag: 1.8, prog: 2.4, fct: 3.0, burn: 3.5, sys: 2.8, qa: 3.1};

function machine(i, esc) {
  const {poly, box, fy, P} = I, {x, my} = pos(i), x0 = x - 1.3, w = 2.6, y0 = my, d = 2.1, Y = y0 + d, X = x0 + w;
  let s = poly([[x0 - .45, y0 - .45, 0], [X + .45, y0 - .45, 0], [X + .45, Y + .45, 0], [x0 - .45, Y + .45, 0]], 'hl');
  const scr = (yF, a, b, z0, z1) => fy(yF, a, b, z0, z1, 'scr');
  switch (ST[i].id) {
    case 'smt': s += box(x0 - .3, y0, 0, w + .6, d, 1.3); for (let k = 0; k < 6; k++) s += fy(Y, x0 + k * .48, x0 + k * .48 + .34, .25, .9, 'lt'); s += box(x0 - .1, y0 + .8, 1.3, w + .2, .35, .35) + box(x0 + 1, y0 + .55, 1.65, .55, .8, .45); break;
    case 'aoi': s += box(x0, y0, 0, w, d, 1.25) + fy(Y, x0 + .35, X - .35, .45, 1.0, 'lt') + box(x - .35, y0 + .7, 1.25, .7, .7, .55) + scr(y0 + 1.4, x - .2, x + .2, 1.5, 1.75); break;
    case 'xray': s += box(x0, y0, 0, w, d, 1.75) + fy(Y, x0 + .4, X - .4, .5, 1.35, 'dk') + fy(Y, x0 + .55, X - .55, .62, 1.22, 'lt') + box(X - .55, y0 + .3, 1.75, .3, .3, .35).replace(/class="(ft|fl|fr) "/g, 'class="lamp"'); break;
    case 'ict': s += box(x0, y0, 0, w, d, .7); for (const [a, b] of [[x0 + .15, y0 + .15], [X - .35, y0 + .15], [x0 + .15, Y - .35], [X - .35, Y - .35]]) s += box(a, b, .7, .2, .2, .75); s += box(x0 - .05, y0 - .05, 1.45, w + .1, d + .1, .3) + box(x - .5, y0 + .6, 1.75, 1, .9, .4); break;
    case 'jtag': s += box(x0 + .2, y0 + .2, 0, w - .4, d - .4, .55) + box(x0 + .5, y0 + .5, .55, 1.0, .8, .28) + scr(y0 + 1.3, x0 + .6, x0 + 1.4, .62, .78) + box(x + .3, y0 + .6, .55, 1.0, .7, .08) + fy(y0 + .6, x + .3, x + 1.3, .63, 1.35, 'dk') + scr(y0 + .6, x + .4, x + 1.2, .72, 1.27); break;
    case 'prog': s += box(x0 + .1, y0 + .1, 0, w - .2, d - .2, .7) + box(x0 + .4, y0 + .3, .7, .9, 1.2, 1.15) + fy(y0 + 1.5, x0 + .5, x0 + 1.2, .9, 1.7, 'lt') + fy(y0 + .5, x + .1, x + 1.1, .7, 1.55, 'dk') + scr(y0 + .5, x + .18, x + 1.02, .8, 1.47); break;
    case 'fct': s += box(x0 + .1, y0, 0, w - .2, d, 2.4); for (let k = 0; k < 4; k++) s += fy(Y, x0 + .3, X - .3, .25 + k * .52, .63 + k * .52, 'lt') + scr(Y, X - .9, X - .45, .33 + k * .52, .55 + k * .52); break;
    case 'burn': s += box(x0 - .1, y0 - .2, 0, w + .2, d + .2, 2.9) + fy(Y, x0 + .15, X - .15, .2, 2.65, 'lt') + fy(Y, x0 + .55, X - .55, 1.1, 2.2, 'dk') + scr(Y, x0 + .65, X - .65, 1.2, 2.1) + fy(Y, X - .5, X - .3, 1.3, 1.9, 'dk'); break;
    case 'sys': s += box(x0 + .2, y0 + .1, 0, w - .4, d - .2, 2.2); for (let k = 0; k < 3; k++) { s += fy(Y - .1, x0 + .35, X - .35, .3 + k * .65, .7 + k * .65, 'dk'); for (let j = 0; j < 6; j++) s += fy(Y - .1, x0 + .45 + j * .3, x0 + .63 + j * .3, .42 + k * .65, .58 + k * .65, 'lt'); } break;
    case 'qa': s += box(x0 + .2, y0 + .2, 0, 1.2, 1.4, 1.1) + box(x0 + .5, y0 + .6, 1.1, .2, .2, .7) + fy(y0 + .8, x0 + .1, x0 + 1.5, 1.8, 2.6, 'dk') + scr(y0 + .8, x0 + .2, x0 + 1.4, 1.88, 2.52) + box(x + .1, y0 + .3, 0, 1.2, 1.5, .55) + box(x + .1, y0 + .3, .55, 1.2, 1.5, .55); break;
  }
  const [bx, by] = P(x, my + d / 2, HZ[ST[i].id] + .5), f = v => v.toFixed(1);
  s += `<g class="bd" id="bd${i}"><circle cx="${f(bx)}" cy="${f(by)}" r="13"/><text x="${f(bx)}" y="${f(by + 4.5)}" text-anchor="middle"></text></g>`;
  const [lx, ly] = P(x, i < 5 ? 1.55 : ROWB + 1.45);
  s += `<text class="nm" x="${f(lx)}" y="${f(ly)}" text-anchor="middle">${esc(ST[i].n)}</text><text class="sb" x="${f(lx)}" y="${f(ly + 18)}" text-anchor="middle">${esc(ST[i].sub)}</text>`;
  return `<g class="st x16-st" id="st${i}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(ST[i].n)}">${s}</g>`;
}

const boardXY = d => { const [x, y] = at(d); return I.P(x, y); };
let curD = 0;
const place = (api, d) => { curD = d; api.at('#board', boardXY(d)); };
const moveTo = (api, d1) => { const d0 = curD; return api.tween(Math.max(420, Math.abs(d1 - d0) * 150), e => place(api, d0 + (d1 - d0) * e)); };
function stOn(api, i) { api.qa('.st').forEach((g, k) => g.classList.toggle('on', k === i)); if (i >= 0) api.pan(I.P(pos(i).x, pos(i).my)[0]); }
function badge(api, i, cls) { const b = api.q('#bd' + i); b.setAttribute('class', 'bd ' + (cls || '')); b.querySelector('text').textContent = {ok: '✓', bad: '✕', may: '?'}[cls] || ''; }
function chipAt(api, i, text, cls) { const p = pos(i), [x, y] = I.P(p.x + 1.5, p.my + 1, i === 7 ? 2.4 : 1.7); api.chip(x, y, text, cls); }
function mesReset(api, empty) { mesN = 0; api.cardB('MES บันทึก', 'SN TB24-0137 (ตัวอย่าง)', api.logTable(['#', 'สถานี', 'ผล'], empty)); }
function mes(api, i, res, cls) { api.log([++mesN, api.esc(ST[i].n), api.res(res, cls)]); }
const passRes = i => i === 0 ? ['DONE', 'done'] : i === 9 ? ['PACK', 'done'] : ['PASS', 'ok'];
function clearScene(api) {
  ST.forEach((_, i) => badge(api, i, '')); stOn(api, -1); api.chip(null);
  api.q('#board').classList.remove('bad'); api.q('#board .tag text').textContent = 'บอร์ด';
}

function showStation(api, i) {
  pick = i;
  api.qa('.st').forEach((g, k) => g.classList.toggle('pick', k === i));
  const s = ST[i];
  api.cardA('สถานี', 'เลือกที่นี่ หรือแตะสถานีในภาพ', `<div class="tabs">${ST.map((t, k) => `<button data-i="${k}" aria-pressed="${k === i}">${api.esc(t.n)}</button>`).join('')}</div>
    <div class="sdet"><h4>${api.esc(s.n)} <span class="kind ${s.k}">${api.esc(s.kn)}</span></h4>
    <dl><dt>ตรวจอย่างไร</dt><dd>${api.md(s.how)}</dd><dt>จับได้ดี</dt><dd>${api.md(s.good)}</dd><dt>ข้อจำกัด</dt><dd>${api.md(s.miss)}</dd></dl></div>`);
  api.A.onclick = e => { const b = e.target.closest('button[data-i]'); if (b) showStation(api, +b.dataset.i); };
}
function defCard(api) {
  api.cardA('ใส่ของเสียให้บอร์ด', 'เลือก 1 แบบ', `<div class="defs">${DEF.map((d, i) => `<button data-i="${i}" aria-pressed="${i === def}">${api.esc(d[0])}</button>`).join('')}</div><p class="defnote">จากนั้นกด <b>ปล่อยบอร์ด</b> แล้วดูว่าสถานีไหนจับได้ก่อน</p>`);
  api.A.onclick = e => { const b = e.target.closest('button[data-i]'); if (!b) return; def = +b.dataset.i; TDX.lessons_b116_enter(api); };
}
function result(hits) {
  const bad = hits.find(h => h[1] === '●'), may = hits.filter(h => h[1] === '○').map(h => ST[h[0]].n), e = TDX.api.esc;
  if (!bad) return '<b class="ok">ผ่านทุกสถานีแล้ว แพ็กได้</b> ผลครบใน MES';
  const i = bad[0];
  return `<b class="bad">จับได้ที่ ${e(ST[i].n)}</b>${may.length ? `<br><b class="may">${e(may.join(' '))}</b> อาจจับได้ในบางกรณี` : ''}<br>` +
    (i <= 4 ? 'จับได้ในช่วง structural ซึ่งยังไม่จ่ายไฟ จึง<b>ชี้ได้ถึงตัวชิ้นหรือเส้นที่เสีย</b> และซ่อมง่ายเพราะยังไม่มีฮีตซิงก์ทับอยู่'
            : 'จับได้ในช่วง functional ซึ่งเห็นอาการจริง <b>แต่บอกได้แค่บริเวณที่เสีย</b> ต้องไล่หาต่อว่าชิ้นไหนเสีย');
}
const labSide = (api, res) => `<div class="blk stepc"><h3><i>?</i>ของเสียแบบไหน สถานีไหนจับ</h3>
  <p>เลือกของเสีย แล้วกด <b>ปล่อยบอร์ด</b> บอร์ดจะหยุดที่สถานีแรกที่จับได้ดี (●) ส่วนสถานีที่จับได้ในบางกรณี (○) จะขึ้นเครื่องหมาย ?</p></div>
  <div class="blk"><div class="result">${res || `ของเสียที่เลือก: <b>${api.esc(DEF[def][0])}</b>`}</div></div>
  <div class="blk"><div class="scroll"><table class="mx"><thead><tr><th></th>${COLN.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>
  ${DEF.slice(1).map((r, k) => `<tr data-i="${k + 1}" class="${k + 1 === def ? 'cur' : ''}"><td>${api.esc(r[0])}</td>${[...r[1]].map(c => `<td>${c.trim()}</td>`).join('')}</tr>`).join('')}
  </tbody></table></div><p class="sample" style="margin-top:8px">● จับได้ดี ○ จับได้ในบางกรณี เป็นผังของโรงงานทั่วไป ไม่ใช่สเปกของโรงงานใดโรงงานหนึ่ง</p></div>`;
function labEnter(api) {
  clearScene(api); place(api, 0); TGT = 0; FOC = -1; frame(api, 0); defCard(api); mesReset(api, 'เลือกของเสีย แล้วกดปล่อยบอร์ด');
  api.side(labSide(api));
  const t = document.querySelector('#labside .mx'); if (t) t.onclick = e => { const tr = e.target.closest('tr[data-i]'); if (tr) { def = +tr.dataset.i; labEnter(api); } };
}
TDX.lessons_b116_enter = labEnter;

/* ---------- motion that follows the teacher ---------- */
const talking = () => !!document.querySelector('#teach li.now');
const fire = p => { Promise.resolve(p).catch(e => { if (e !== 'stop') console.error(e); }); };
const LEN = (BEND + 0.5) * 2 + ROWB;
let TGT = 0, FOC = -1, gh = [0, LEN / 2], dash = 0, ph = 0;
const WORK = {smt: 'press', aoi: 'scan', xray: 'beam', ict: 'press', jtag: 'link', prog: 'link', fct: 'link', burn: 'heat', sys: 'link', qa: 'link'};
// one frame: belt rail runs, two other boards ride the belt, our board drives to TGT, the focused station works on it
function frame(api, dt) {
  dash = (dash - dt * 0.03) % 24; api.q('.rail').setAttribute('stroke-dashoffset', dash.toFixed(1));
  gh = gh.map((d, k) => { const n = (d + dt * 0.0035) % LEN; api.at('#x16g' + k, boardXY(n)); api.q('#x16g' + k).style.opacity = Math.abs(n - curD) < 2.2 ? 0 : .5; return n; });
  if (Math.abs(TGT - curD) > .01) { const st = Math.min(Math.abs(TGT - curD), dt * 0.009); place(api, curD + Math.sign(TGT - curD) * st); }
  ph += dt * 0.004;
  const w = api.q('#x16wk'), rg = api.q('#x16wkr');
  if (FOC < 0) { w.style.opacity = 0; rg.style.opacity = 0; return; }
  const p = pos(FOC), [mx, my] = I.P(p.x, p.my + 1.05, HZ[ST[FOC].id]), [bx, by] = boardXY(curD), s = Math.sin(ph), tri = Math.abs((ph / Math.PI) % 2 - 1);
  let xy;
  switch (WORK[ST[FOC].id]) {
    case 'press': xy = [bx, by - 8 - 46 * Math.abs(s)]; break;
    case 'scan': xy = [bx + 34 * s, by - 26 + 8 * Math.cos(ph * 2)]; break;
    case 'beam': xy = [mx + (bx - mx) * tri, my + (by - 8 - my) * tri]; break;
    case 'heat': xy = [mx + 10 * Math.sin(ph * 3), my - 10 - 20 * tri]; break;
    default: xy = [mx + (bx - mx) * tri, my + (by - 8 - my) * tri];
  }
  w.style.opacity = 1; api.at(w, xy);
  rg.style.opacity = .55 + .35 * Math.sin(ph * 1.5); rg.setAttribute('r', (26 + 6 * Math.sin(ph * 1.5)).toFixed(1)); api.at(rg, [bx, by - 6]);
}
function ambient(api, ms) { let last = 0; return api.tween(ms, (e, k) => { const dt = (k - last) * ms; last = k; frame(api, dt); }); }
async function motion(api) { do { await ambient(api, 1500); } while (talking()); }
// cue helpers: drive the board to station i and make it the one that works
function goSt(api, i, text, cls) { TGT = pos(i).d; FOC = i; stOn(api, i); showStation(api, i); chipAt(api, i, text || ST[i].act, cls); }
function done(api, i) { if (api.q('#bd' + i).classList.contains('ok')) return; badge(api, i, 'ok'); mes(api, i, ...passRes(i)); }
const say16 = (api, i, text, cls) => chipAt(api, i, text, cls);
const CUE = [
  [a => goSt(a, 0), a => { done(a, 0); say16(a, 0, 'MES จดผลทุกครั้งที่บอร์ดผ่านสถานี'); }, a => { done(a, 0); goSt(a, 1, 'ถ่ายภาพแล้วเทียบกับแบบ: หาย เอียง กลับขั้ว'); },
   a => say16(a, 1, 'AOI ไม่เห็นค่าของชิ้น และขาใต้ BGA', 'may'), a => { done(a, 1); goSt(a, 2); },
   a => { a.q('#st1').classList.add('on'); say16(a, 2, 'AOI และ X-ray ไม่แตะบอร์ด ไม่จ่ายไฟ = structural'); },
   a => { a.q('#st1').classList.remove('on'); done(a, 2); say16(a, 2, 'ภาพปกติ ยังไม่ยืนยันว่าไฟฟ้าถึงกันจริง', 'may'); }],
  [a => goSt(a, 3, 'แผ่นกดด้านบนกดบอร์ดลง'), a => say16(a, 3, 'fixture: เข็มแตะ test pad'), a => say16(a, 3, 'วัดทีละชิ้น ยังไม่จ่ายไฟ'),
   a => say16(a, 3, 'R27 ค่าผิด → จอบอก R27 ซ่อมตัวนั้นได้เลย', 'bad'), a => { done(a, 3); goSt(a, 4, 'ไม่มี test pad ใต้ BGA ใช้ JTAG'); },
   a => say16(a, 4, 'ชิปส่งสัญญาณออกขาตัวเอง แล้วอ่านอีกฝั่ง'), a => { done(a, 4); say16(a, 3, 'fail ที่ ICT ให้หาสาเหตุจากผล ICT ก่อน', 'may'); a.q('#st3').classList.add('on'); }],
  [a => goSt(a, 5), a => say16(a, 5, 'เขียน flash, CPLD และ FRU (serial, MAC)'), a => say16(a, 5, 'ขอเลขจาก MES → เขียน → อ่านกลับเทียบทุกช่อง'),
   a => say16(a, 5, 'console 115200 8N1'), a => { done(a, 5); goSt(a, 6); }, a => say16(a, 6, 'functional: ถามว่าทำงานได้ไหม'),
   a => say16(a, 6, 'C กรองไฟหายตัวหนึ่ง บอร์ดก็ยังบูตได้', 'may'), a => { done(a, 6); say16(a, 6, 'FCT fail ห้ามแก้ limit เอง', 'bad'); }],
  [a => goSt(a, 7, 'บอร์ดเข้าไปในตู้ burn-in'), a => say16(a, 7, 'ทำงานจริงต่อเนื่องนาน และร้อนกว่าปกติ'), a => say16(a, 7, 'ร้อนแล้วขยายตัวไม่เท่ากัน จุดอ่อนจึงโผล่ในโรงงาน', 'may'),
   a => { done(a, 7); goSt(a, 8, 'ตรวจ PSU พัดลม อุณหภูมิผ่าน BMC'); }, a => say16(a, 8, 'ส่งข้อมูลวนกลับทุกพอร์ต แล้วนับบิตผิด (BER)'),
   a => { done(a, 8); goSt(a, 9, 'Hi-pot แล้ว QA ตรวจ เช็กผลใน MES'); }, a => { done(a, 9); say16(a, 9, 'ผลครบทุกสถานีใน MES แพ็กได้'); },
   a => { FOC = 7; stOn(a, 7); say16(a, 7, 'ตกใน burn-in แล้วพักเย็นจนผ่าน ยังไม่ถือว่าดี', 'bad'); }]
];

TDX.add({
  id: 'b1-16',
  title: 'ไลน์ผลิต จาก SMT ถึงทดสอบทั้งเครื่อง',
  sub: 'บอร์ดหนึ่งแผ่นต้องผ่านหลายสถานี แต่ละสถานี **ตรวจคนละเรื่อง** จึงจับของเสียได้คนละแบบ',
  cap: 'เป็นลำดับแบบโรงงานทั่วไป ไลน์จริงแต่ละที่อาจต่างกันได้',
  alt: 'ไลน์ผลิต 10 สถานี บอร์ดวิ่งบนสายพานรูปตัว U',
  view: [1040, 610],
  css: `
#scene .x16-st .ft{fill:light-dark(#eef0f2,#5a616b)}#scene .x16-st .fl{fill:light-dark(#d9dde1,#4a5058)}#scene .x16-st .fr{fill:light-dark(#c4c9cf,#3d424a)}
#scene .x16-st .ft,#scene .x16-st .fl,#scene .x16-st .fr{stroke:#6b7279}
#scene .x16-st .lt{fill:#27303a;stroke:#6b7279}#scene .x16-st .dk{fill:#3a3f45;stroke:#22262a}
#scene .x16-st.on .ft,#scene .x16-st.on .fl,#scene .x16-st.on .fr{stroke:var(--y);stroke-width:2}
#scene .x16-silk{fill:none;stroke:#f4f4ef;stroke-width:.8;opacity:.85}
#scene .x16-pad{fill:#d9a93a;stroke:#8a6a12;stroke-width:.4}
#scene .x16-p1{fill:#e8ecef}
#scene .x16-ghost .pcb{fill:#2f8a57;stroke:#165c35;stroke-width:1}#scene .x16-ghost .ic{fill:#1d2433;stroke:#0d1018}
#scene .x16-wk{fill:var(--y);stroke:#8a6200;stroke-width:1.5;opacity:0}
#scene .x16-wkr{fill:none;stroke:var(--y);stroke-width:2.5;stroke-dasharray:5 4;opacity:0}
`,
  steps: STEPS,
  draw(api) {
    I = api.iso(30, 350, 92);
    const {poly, P} = I, w = .42, f = v => v.toFixed(1);
    let belt = poly([[-0.8, -w, 0], [BEND + w, -w, 0], [BEND + w, w, 0], [-0.8, w, 0]], 'belt') +
      poly([[BEND - w, -w, 0], [BEND + w, -w, 0], [BEND + w, ROWB + w, 0], [BEND - w, ROWB + w, 0]], 'belt') +
      poly([[-0.8, ROWB - w, 0], [BEND + w, ROWB - w, 0], [BEND + w, ROWB + w, 0], [-0.8, ROWB + w, 0]], 'belt');
    belt += `<polyline class="rail" points="${[[-0.6, 0], [BEND, 0], [BEND, ROWB], [-0.6, ROWB]].map(([a, b]) => P(a, b).map(f).join(',')).join(' ')}"/>`;
    const rel = a => I.pts(a).replace(/(-?\d+\.\d),(-?\d+\.\d)/g, (m, x, y) => `${f(+x - 350)},${f(+y - 92)}`);
    const ghost = k => `<g class="x16-ghost" id="x16g${k}"><polygon class="pcb" points="${rel([[-.6, -.34, .1], [.6, -.34, .1], [.6, .34, .1], [-.6, .34, .1]])}"/><polygon class="ic" points="${rel([[-.2, -.16, .12], [.2, -.16, .12], [.2, .16, .12], [-.2, .16, .12]])}"/></g>`;
    const board = `<g id="board"><polygon class="pcb" points="${rel([[-.75, -.42, .12], [.75, -.42, .12], [.75, .42, .12], [-.75, .42, .12]])}"/><polygon class="x16-silk" points="${rel([[-.68, -.36, .125], [.68, -.36, .125], [.68, .36, .125], [-.68, .36, .125]])}"/>${[[-.55, -.25], [-.55, .05], [.45, -.28], [.45, .12], [-.1, .3]].map(([a, b]) => `<polygon class="x16-pad" points="${rel([[a, b, .13], [a + .12, b, .13], [a + .12, b + .1, .13], [a, b + .1, .13]])}"/>`).join('')}<polygon class="ic" points="${rel([[-.25, -.2, .14], [.25, -.2, .14], [.25, .2, .14], [-.25, .2, .14]])}"/><circle class="x16-p1" r="1.8" cx="${f(I.P(-.19, -.14, .15)[0] - 350)}" cy="${f(I.P(-.19, -.14, .15)[1] - 92)}"/><g class="tag"><rect x="-34" y="-46" width="68" height="22" rx="4"/><text x="0" y="-30.5" text-anchor="middle">บอร์ด</text></g></g>`;
    return I.grid(-4, 24, -5, 14) + [0, 1, 2, 3, 4].map(i => machine(i, api.esc)).join('') + `<g>${belt}</g>` + ghost(0) + ghost(1) + [9, 8, 7, 6, 5].map(i => machine(i, api.esc)).join('') + board + '<circle class="x16-wkr" id="x16wkr" r="30"/><circle class="x16-wk" id="x16wk" r="6"/>';
  },
  init(api) {
    const sel = e => { const g = e.target.closest('.st'); if (g) showStation(api, +g.dataset.i); };
    api.svg.onclick = sel;
    api.svg.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.st')) { e.preventDefault(); e.stopPropagation(); sel(e); } };
  },
  before(api, k) {
    clearScene(api); mesReset(api, 'ยังไม่มีผล กด PLAY เพื่อให้บอร์ดเริ่มวิ่ง');
    for (let s = 0; s < k; s++) for (const i of STEPS[s].st) { badge(api, i, 'ok'); mes(api, i, ...passRes(i)); }
    place(api, k ? pos(STEPS[k - 1].st.at(-1)).d : 0); TGT = curD; FOC = -1; frame(api, 0);
    showStation(api, STEPS[k].st[0]);
  },
  async play(api, k) {
    TGT = curD; FOC = -1;
    await motion(api);
    for (const i of STEPS[k].st) done(api, i);
    TGT = pos(STEPS[k].st.at(-1)).d; place(api, TGT); FOC = -1; frame(api, 0);
    stOn(api, -1); api.chip(null);
  },
  cue(api, step, i) {
    if (step === 'lab') {
      const row = DEF[def][1];
      if (i === 0) { api.qa('.st').forEach((g, k) => g.classList.toggle('on', k === 2 || k === 4)); api.chip(...I.P(12, -4, 3), 'เลือกของเสีย เช่น ' + DEF[def][0]); }
      if (i === 1) { api.chip(null); place(api, 0); TGT = pos(4).d; FOC = 0; fire((async () => { for (let t = 0; t < 7; t++) { await ambient(api, 900); const n = ST.findIndex((_, j) => pos(j).d >= curD - .3); if (n >= 0) { FOC = n; stOn(api, n); } } FOC = -1; frame(api, 0); })()); }
      if (i === 2) { ST.forEach((s0, k) => { const c = COLS.indexOf(s0.id); badge(api, k, c >= 0 && row[c] === '○' ? 'may' : ''); }); api.chip(...I.P(12, -4, 3), '? = อาจจับได้ในบางกรณี', 'may'); }
      if (i === 3) { api.qa('.st').forEach((g, k) => g.classList.toggle('on', k >= 1 && k <= 4)); api.chip(...I.P(6, -4, 3), 'structural: AOI X-ray ICT JTAG'); fire(api.sleep(2600).then(() => { api.qa('.st').forEach((g, k) => g.classList.toggle('on', k >= 6 && k <= 8)); api.chip(...I.P(12, ROWB + 3, 3), 'functional: FCT burn-in ทั้งเครื่อง'); })); }
      return;
    }
    const f = CUE[step]?.[i]; if (f) f(api);
  },
  lab: {
    name: 'ลองใส่ของเสีย', run: 'ปล่อยบอร์ด',
    photos: [{f: 'xray_bga_joint.jpg', t: 'ขาลัดใต้ BGA ดูได้จาก X-ray ถ้าลูกบัดกรีสองลูกเชื่อมติดกันจะเห็นเป็นก้อนยาว ส่วนขาขาดดูจากภาพไม่ได้ ต้องให้ JTAG ตรวจ'}],
    say: ['ในห้องทดลองนี้ ให้เลือกของเสียหนึ่งแบบจากปุ่มในการ์ด เช่น ขาลัดใต้ BGA', 'แล้วกดปล่อยบอร์ด บอร์ดจะวิ่งผ่านทีละสถานี และหยุดที่สถานีแรกที่จับของเสียนั้นได้ดี', 'สถานีที่ขึ้นเครื่องหมายคำถาม คือสถานีที่อาจจับได้ในบางกรณีเท่านั้น', 'ลองเทียบดูว่าของเสียแบบไหนถูกจับได้ตั้งแต่ช่วง structural และแบบไหนต้องรอถึงช่วง functional ซึ่งชี้ชิ้นที่เสียได้ยากกว่า'],
    enter: labEnter,
    async go(api) {
      clearScene(api); place(api, 0); mesReset(api, ''); api.side(labSide(api));
      const row = DEF[def][1], hits = [];
      for (let i = 0; i < ST.length; i++) {
        await moveTo(api, pos(i).d);
        const c = COLS.indexOf(ST[i].id), m = c < 0 ? ' ' : row[c];
        stOn(api, i);
        if (m === '●') {
          chipAt(api, i, 'จับได้: ' + DEF[def][0], 'bad'); badge(api, i, 'bad'); mes(api, i, 'FAIL', 'bad');
          api.q('#board').classList.add('bad'); api.q('#board .tag text').textContent = 'FAIL';
          hits.push([i, '●']); break;
        }
        if (m === '○') { chipAt(api, i, 'อาจจับได้ในบางกรณี', 'may'); badge(api, i, 'may'); mes(api, i, 'PASS?', 'may'); hits.push([i, '○']); await api.sleep(1300); }
        else { chipAt(api, i, ST[i].act); await api.sleep(700); badge(api, i, 'ok'); mes(api, i, ...passRes(i)); }
        await api.sleep(200);
      }
      stOn(api, -1);
      api.side(labSide(api, result(hits)));
    }
  }
});
}
