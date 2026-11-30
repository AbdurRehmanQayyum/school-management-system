import assert from 'node:assert/strict';
import { randomUUID, createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';

// Uses real HTTP and PostgreSQL through the API. Run only on a disposable,
// migrated, seeded database: this suite creates isolated schools and fee data.
const base = process.env.API_BASE_URL ?? 'http://localhost:5080';
let passed = 0;
function check(value, message) { assert.ok(value, message); passed++; }
function equal(actual, expected, message) { assert.deepEqual(actual, expected, message); passed++; }
async function req(path, { method='GET', token, body, status=200 }={}) {
  const response=await fetch(base+path,{method,headers:{...(token?{Authorization:`Bearer ${token}`} :{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});
  const text=await response.text();
  const allowed=Array.isArray(status)?status:[status];
  assert.ok(allowed.includes(response.status),`${method} ${path}: ${response.status} ${text.slice(0,700)}`);passed++;
  return { status:response.status, data:text&&response.headers.get('content-type')?.includes('json')?JSON.parse(text):null };
}
const post=(path,body,token,status=200)=>req(path,{method:'POST',body,token,status});
const tag=randomUUID().replaceAll('-','').slice(0,10);
async function school(prefix) {
  const code=`${prefix}_${tag}`.toUpperCase();
  const auth=(await post('/api/auth/setup',{school:{name:`Fees ${prefix}`,code},campusName:'Main',principal:{name:'Ahmed Khan',username:'admin',password:'Integration12345'},session:{name:'2026-27',startDate:'2026-04-01',endDate:'2027-03-31'}})).data;
  const campus=(await req('/api/campuses',{token:auth.token})).data.items[0];
  const cls=(await post('/api/classes',{campusId:campus.id,name:'Class 1',level:1},auth.token,201)).data;
  const section=(await post('/api/sections',{classId:cls.id,name:'A'},auth.token,201)).data;
  const students=[];
  for (let i=1;i<=2;i++) students.push((await post('/api/students',{campusId:campus.id,sectionId:section.id,admissionNo:`ST-${i}`,name:`Student ${i}`,fatherName:'Ahmed Khan'},auth.token,201)).data);
  return {...auth,code,campus,cls,students};
}
const a=await school('FEESA'), b=await school('FEESB');
const token=a.token, student=a.students[0], second=a.students[1];
const head=(code,amount,frequency='MONTHLY',extra={})=>post('/api/fees/heads',{name:code,code,amount,frequency,classId:null,...extra},token,201).then(x=>x.data);
const plan=(id,items,t=token,status=200)=>req(`/api/fees/plans/${id}`,{method:'PUT',body:{items},token:t,status});
const generate=(year,month,extra={},t=token)=>post('/api/fees/bills/generate',{mode:'MONTHLY',year,month,...extra},t);
const billList=async(t=token)=> (await req('/api/fees/bills?pageSize=100',{token:t})).data.items;
const bill=async(id,t=token)=> (await req(`/api/fees/bills/${id}`,{token:t})).data;
const pay=(id,amount,extra={},t=token,status=201)=>post('/api/fees/payments',{studentId:id,amount,method:'CASH',...extra},t,status);

await req('/api/fees/heads',{status:401});
const tuition=await head('TUITION',333.35), fixed=await head('FIXED',100), regular=await head('REGULAR',199.99), admission=await head('ADMISSION',3000,'ONE_TIME');
await post('/api/fees/heads',{name:'bad',code:'BAD',amount:-1,frequency:'MONTHLY'},token,400);
await post('/api/fees/heads',{name:'bad',code:'BAD',amount:1.001,frequency:'MONTHLY'},token,400);
await post('/api/fees/heads',{name:'duplicate',code:'tuition',amount:1,frequency:'MONTHLY'},token,409);
const initial=[{feeHeadId:tuition.id,discountType:'PERCENT',discountValue:10},{feeHeadId:fixed.id,discountType:'FIXED',discountValue:150},{feeHeadId:regular.id},{feeHeadId:admission.id}];
const planned=(await plan(student.id,initial)).data;
equal(planned.items.find(x=>x.feeHead.id===tuition.id).effectiveAmount,300.01,'PERCENT discount rounds half away from zero');
equal(planned.items.find(x=>x.feeHead.id===fixed.id).effectiveAmount,0,'FIXED discount floors at zero');
await plan(second.id,[{feeHeadId:regular.id}]);
equal((await generate(2026,9)).data,{created:2,skipped:0},'Monthly generation creates eligible students only');
equal((await generate(2026,9)).data,{created:0,skipped:2},'Second generation is idempotent');
let all=await billList();
const september=all.find(x=>x.student.id===student.id), secondSeptember=all.find(x=>x.student.id===second.id);
equal([september.grossAmount,september.discountAmount,september.netAmount,september.paidAmount,september.status],[633.34,133.34,500,0,'UNPAID'],'Bill sums snapshot all monthly heads');
equal(september.dueDate,'2026-09-10','Default due date is the tenth');
const snapshot=await bill(september.id);
equal(snapshot.items.find(x=>x.feeHeadId===tuition.id).discountAmount,33.34,'Rounded discount is persisted once');
await post('/api/fees/bills/generate',{mode:'ONE_TIME',studentId:student.id,year:2026,month:9,dueDate:'2026-12-01'},token);
equal((await post('/api/fees/bills/generate',{mode:'ONE_TIME',studentId:student.id,year:2027,month:1},token)).data,{created:0,skipped:1},'One-time generation is independently idempotent');
const oneTime=(await billList()).find(x=>x.frequency==='ONE_TIME');
check(oneTime.year===2026&&oneTime.month===9&&oneTime.netAmount===3000,'One-time and monthly bills coexist in one period');
await req(`/api/fees/heads/${tuition.id}`,{method:'PUT',token,body:{name:'Changed tuition',code:'TUITION',classId:null,amount:999,frequency:'MONTHLY',isActive:true}});
await plan(student.id,[{feeHeadId:regular.id}]);
equal((await bill(september.id)).items,snapshot.items,'Head/plan edits do not mutate existing bill snapshots');
equal((await generate(2026,10)).data.created,2,'Future bills use current plans');
all=await billList();
const october=all.find(x=>x.student.id===student.id&&x.month===10);
equal(october.netAmount,199.99,'Changed plan affects only later generation');
await pay(student.id,100,{allocations:[{billId:september.id,amount:100}]});
equal((await bill(september.id)).bill.status,'PARTIALLY_PAID','Partial payment transition');
await pay(student.id,4000,{},token,400);
await pay(student.id,10,{allocations:[{billId:september.id,amount:5}]},token,400);
await pay(student.id,10,{allocations:[{billId:september.id,amount:5},{billId:september.id,amount:5}]},token,400);
await pay(student.id,10,{allocations:[{billId:secondSeptember.id,amount:10}]},token,400);
await pay(student.id,1.001,{},token,400);
const auto=(await pay(student.id,450,{method:'ONLINE'})).data;
equal(auto.receiptNo,`${a.code}-R-0002`,'Rejected payments do not consume receipt numbers');
equal(auto.allocations.find(x=>x.billId===september.id).amount,400,'Oldest due bill is paid first');
equal(auto.allocations.find(x=>x.billId===october.id).amount,50,'Remainder flows to the next oldest bill');
equal((await bill(september.id)).bill.status,'PAID','Partial to paid transition');
equal((await bill(october.id)).bill.paidAmount,50,'Second bill is partially paid');
await pay(student.id,149.99,{method:'CHEQUE'});
equal((await bill(october.id)).bill.status,'PAID','Auto allocation settles the exact balance');
equal((await bill(september.id)).allocations.length,2,'Bill detail includes payment allocations');
await req(`/api/fees/payments/${auto.id}`,{token});
await req(`/api/fees/payments/${auto.id}`,{method:'PUT',token,body:{amount:1},status:405});
await req(`/api/fees/payments/${auto.id}`,{method:'DELETE',token,status:405});
await post(`/api/fees/bills/${oneTime.id}/waive`,undefined,token);
await pay(student.id,1,{allocations:[{billId:oneTime.id,amount:1}]},token,400);
const defaulters=(await req('/api/fees/reports/defaulters?asOf=2027-01-01',{token})).data;
equal(defaulters.total,1,'Paid and waived bills are excluded from defaulters');
equal([defaulters.items[0].student.id,defaulters.items[0].overdueCount,defaulters.items[0].totalDue,defaulters.items[0].oldestDueDate],[second.id,2,399.98,'2026-09-10'],'Defaulters aggregate debt per student');
await req(`/api/fees/reports/defaulters?classId=${a.cls.id}&year=2026&month=10&asOf=2027-01-01&pageSize=1`,{token});
await req('/api/fees/bills?page=0',{token,status:400});
await req('/api/fees/bills?status=999',{token,status:400});
await req('/api/fees/payments?month=13',{token,status:400});
const lists=(await req(`/api/fees/payments?studentId=${student.id}&pageSize=1`,{token})).data;
equal([lists.total,lists.items.length,lists.pageSize],[3,1,1],'Payment pagination');

// Counter initialization races and tenant independent sequences.
const bheads=await Promise.all(['ONE','TWO'].map(code=>post('/api/fees/heads',{name:code,code,amount:100,frequency:'MONTHLY'},b.token,201)));
const foreignHead=bheads[0].data;
await plan(b.students[0].id,[{feeHeadId:foreignHead.id}],b.token);
equal((await generate(2026,9,{},b.token)).data.created,1,'Other school generation');
const bBill=(await billList(b.token))[0];
equal(bBill.billNo,`${b.code}-202609-0001`,'Bill sequence is independent per school');
equal((await pay(b.students[0].id,50,{},b.token)).data.receiptNo,`${b.code}-R-0001`,'Receipt sequence is independent per school');
for(const [path,method,body] of [
 [`/api/fees/heads/${tuition.id}`,'GET'],[`/api/fees/bills/${september.id}`,'GET'],[`/api/fees/payments/${auto.id}`,'GET'],[`/api/fees/plans/${student.id}`,'GET'],
 [`/api/fees/bills/${september.id}/waive`,'POST'],[`/api/fees/heads/${tuition.id}`,'DELETE'],
 [`/api/fees/plans/${student.id}`,'PUT',{items:[]}],
 [`/api/fees/bills?studentId=${student.id}`,'GET'],[`/api/fees/bills?classId=${a.cls.id}`,'GET'],
 [`/api/fees/reports/defaulters?classId=${a.cls.id}`,'GET']
]) await req(path,{method,body,token:b.token,status:404});
const beforePlan=(await req(`/api/fees/plans/${student.id}`,{token})).data.items;
await plan(student.id,[{feeHeadId:tuition.id},{feeHeadId:foreignHead.id}],token,404);
equal((await req(`/api/fees/plans/${student.id}`,{token})).data.items,beforePlan,'Plan replacement rolls back on a foreign head');
await plan(student.id,[{feeHeadId:regular.id},{feeHeadId:regular.id}],token,400);
await plan(student.id,[{feeHeadId:regular.id,discountType:'FIXED',discountValue:-1}],token,400);
await pay(student.id,1,{allocations:[{billId:bBill.id,amount:1}]},token,404);
await req(`/api/fees/heads/${regular.id}`,{method:'DELETE',token,status:409});
await req(`/api/fees/heads/${tuition.id}`,{method:'DELETE',token,status:409});
const removable=await head('REMOVE',1);
await req(`/api/fees/heads/${removable.id}`,{method:'DELETE',token});
await req(`/api/fees/heads/${removable.id}`,{token,status:404});
const clsB=(await post('/api/classes',{campusId:a.campus.id,name:'Class 2',level:2},token,201)).data;
const scoped=await head('SCOPED',1,'MONTHLY',{classId:clsB.id});
await plan(student.id,[{feeHeadId:scoped.id}],token,400);
await post('/api/fees/heads',{name:'foreign class',code:'FOREIGN',amount:1,frequency:'MONTHLY',classId:b.cls.id},token,404);
await req(`/api/fees/heads/${regular.id}/active`,{method:'PATCH',token,body:{isActive:false}});
equal((await req('/api/fees/heads?isActive=false',{token})).data.total,1,'Inactive head filter');
await plan(student.id,[{feeHeadId:regular.id}],token,400);
equal((await generate(2026,11)).data,{created:0,skipped:0},'Inactive heads do not generate charges');
await req(`/api/fees/heads/${regular.id}/active`,{method:'PATCH',token,body:{isActive:true}});
await req(`/api/students/${second.id}`,{method:'PATCH',token,body:{status:'LEFT'}});
equal((await generate(2026,12,{classId:a.cls.id})).data.created,1,'Only active students are billed');
await req(`/api/students/${second.id}`,{method:'PATCH',token,body:{status:'ACTIVE'}});

const parallel=await Promise.all(Array.from({length:4},()=>generate(2027,1)));
equal(parallel.reduce((sum,x)=>sum+x.data.created,0),2,'Concurrent generation creates each student once');
equal(parallel.reduce((sum,x)=>sum+x.data.skipped,0),6,'Concurrent duplicate generations skip consistently');
const raced=await Promise.all([pay(b.students[0].id,40,{},b.token,[201,400]),pay(b.students[0].id,40,{},b.token,[201,400])]);
equal(raced.map(x=>x.status).sort(),[201,400],'Concurrent payments cannot over-allocate a bill');
equal((await bill(bBill.id,b.token)).bill.paidAmount,90,'Concurrent payment balance remains correct');
equal((await pay(b.students[0].id,10,{},b.token)).data.receiptNo,`${b.code}-R-0003`,'Concurrent rejected payment leaves no receipt gap');
equal((await bill(bBill.id,b.token)).bill.status,'PAID','Concurrent scenario settles correctly');
// Fail after an earlier student's bill number has already been allocated.
// Both the entire generation batch and its counter updates must roll back.
const huge1=await head('HUGE1',6000000000000000), huge2=await head('HUGE2',6000000000000000);
const byId=[student,second].sort((x,y)=>x.id.localeCompare(y.id));
await plan(byId[0].id,[{feeHeadId:regular.id}]);
await plan(byId[1].id,[{feeHeadId:huge1.id},{feeHeadId:huge2.id}]);
await post('/api/fees/bills/generate',{mode:'MONTHLY',year:2030,month:1},token,400);
equal((await req('/api/fees/bills?year=2030&month=1',{token})).data.total,0,'A late generation failure rolls back the entire batch');
await plan(byId[1].id,[{feeHeadId:regular.id}]);
equal((await generate(2030,1)).data,{created:2,skipped:0},'Generation can be retried after rollback');
const numbered=(await billList()).map(x=>Number(x.billNo.split('-').at(-1))).sort((x,y)=>x-y);
equal(numbered,Array.from({length:numbered.length},(_,i)=>i+1),'Bill numbers are gap-free across periods and frequencies');

const secret=process.env.Jwt__Secret??JSON.parse(readFileSync(new URL('../src/SchoolManagement.Api/appsettings.Development.json',import.meta.url))).Jwt.Secret;
const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url'));
function roleToken(role){const encoded=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({...claims,role})).toString('base64url');return encoded+'.'+createHmac('sha256',secret).update(encoded).digest('base64url');}
await req('/api/fees/heads',{token:roleToken('TEACHER')});
await post('/api/fees/heads',{name:'Denied',code:'DENIED',amount:1,frequency:'MONTHLY'},roleToken('TEACHER'),403);
await post('/api/fees/heads',{name:'Admin',code:'ADMIN_ROLE',amount:1,frequency:'MONTHLY'},roleToken('ADMIN'),201);
await post('/api/fees/heads',{name:'Super',code:'SUPER_ROLE',amount:1,frequency:'MONTHLY'},roleToken('SUPER_ADMIN'),201);

const demo=(await post('/api/auth/login',{schoolCode:'DEMO',username:'admin',password:'admin12345'})).data;
equal((await req('/api/fees/heads',{token:demo.token})).data.total,4,'DEMO seeds four fee heads');
const demoBills=(await req('/api/fees/bills?pageSize=100',{token:demo.token})).data;
equal(demoBills.total,30,'DEMO seeds current-month bills for 30 students');
equal(demoBills.items.filter(x=>x.status==='PAID').length,1,'DEMO full payment');
equal(demoBills.items.filter(x=>x.status==='PARTIALLY_PAID').length,1,'DEMO partial payment');
equal((await req('/api/fees/payments',{token:demo.token})).data.total,2,'DEMO seeds two immutable payments');
equal((await req('/api/fees/reports/defaulters',{token:demo.token})).data.total,29,'DEMO defaulters are populated on day one');
console.log(`PASS: ${passed} Fees HTTP assertions; 0 failures.`);
