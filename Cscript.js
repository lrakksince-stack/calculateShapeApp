//部品取得 

const startXinput = document.getElementById('startX')
const startZinput = document.getElementById('startZ')

const shapeTypeSelect=document.getElementById('shapeType')
const shapeFields = document.getElementById('shapeFields')
const shapeNote = document.getElementById('shapeNote')

const addShapeButton = document.getElementById('addShapeButton')
const clearButton = document.getElementById('clearButton')
const upButton = document.getElementById('upButton')
const downButton = document.getElementById('downButton')

const makeTab = document.getElementById('makeTab')
const listTab = document.getElementById('listTab')

const makePage = document.getElementById('makePage')
const drawPage = document.getElementById('drawPage')
const listPage = document.getElementById('listPage')

const shapes=[]
const dimentions=[]

let nextShapeId=1
let nextPointId=1
let nextDimentionId=1
let selectedShapeId = null
let lastPoints =[]
let editingShapeId = null
   //ここからは始点を変える前の値を入れる名前をつくる
   let beforeStartX = startXinput.value
   let beforeStartZ = startZinput.value

   
const names = { start: "始点", cylinder: "外径", step: "端面", tepa: "テーパ", R: "R", C: "C", Rstart: "R始まり", Rend: "R終わり", Cstart: "C始まり", Cend: "C終わり" }
const labels = {lengthZ:"長さ",zLength:"長さ",diameterX:"直径",endX:"直径",angle:"角度",slantLength:"斜面",radius:"R",C:"C"}
const notes ={cylinder:"直径はそのままで、Z方向にまっすぐ削ります",
step:"Z位置そのままでX方向(直径)を変えます",
tepa:"XとZを同時に動かして、斜めに削ります",
R:"１つ前の加工終わりの角にRをつけます",
C:"１つ前の加工の終わりの角にC面を付けます"}


//入力欄から始点を読み取り、始点が正しいか調べる=============
function readStartCoordinates(){

const startXvalue = startXinput.value
const startZvalue = startZinput.value

if(startXvalue ==="" || startZvalue ===""){

alert("値が入力されていません")
return;

}else if(startXvalue < 0){

alert("正の値を入力してください")
return;

}

const startX = Number(startXvalue)
const startZ = Number(startZvalue)

if(Number.isFinite(startX) === false || Number.isFinite(startZ) === false){

return;

}

return {id:"point-0",X: startX ,Z:startZ}

};

//ここからは形の終点から始点に向かう線の向きを返す関数を作る==============
function getDirection(shape,fromPoint,toPoint,tepa){

let direction = null

if(shape.type === "cylinder"){

direction = [1,0]

}
//ここからは段差の向きを入れる
if(shape.type ==="step" && fromPoint.X !== null && toPoint.X !== null){

if(toPoint.X <fromPoint.X){

direction =[0,1]

}else{

direction = [0,-1]

}

}
//ここからはテーパの向きを入れる
if(shape.type ==="tepa" && tepa.zLength !== null && tepa.radius !== null){

const length = Math.hypot(tepa.zLength,tepa.radius)

direction = [tepa.zLength/length,tepa.radius/length]

if(tepa.direction ==="thick"){

direction = [tepa.zLength/length,-tepa.radius/length]

}

}

return direction

};

//ここからは角からRの侵入接点までの長さを返す関数====================
function getCutLength(beforeDirection,afterDirection,cornerSize){

const cosine = beforeDirection[0] * afterDirection[0] + beforeDirection[1] * afterDirection[1]

const angle = Math.acos(cosine)

const cutLength = cornerSize / Math.tan(angle/2)

return cutLength
};

//ここからは形の始点IDを返す関数============================
function getStartId(shapeList,shapeNumber,startId){

const beforeShapes = shapeList.slice(0,shapeNumber).filter(one => one.type !=="R" && one.type !=="C")

if(beforeShapes.length === 0){
return startId

}

return beforeShapes[beforeShapes.length -1].endPointId

};

//登録済み形状を始点から計算==========================

function calculateProfile(start,shapeList,dimentionList){

const points=[{id:start.id,X:start.X,Z:start.Z,type:"start"}]

const links = []
let previousId = start.id

for(const shape of shapeList){ //形の一覧と寸法一覧から点同士の繋がりの一覧を作る

if(shape.type ==="cylinder"){

links.push({axis:"X",fromId:previousId,toId:shape.endPointId,add:0})

}else if(shape.type ==="step"){

links.push({axis:"Z",fromId:previousId,toId:shape.endPointId,add:0})

}
//ここからはRかCのときは、測り始める点を変えない
if(shape.type !=="R" && shape.type !=="C"){
previousId = shape.endPointId

}
}
//ここからはRの進入接点の番号を集める
const tangentIds = []

for(const shape of shapeList){

if(shape.type === "R"){

tangentIds.push(shape.endPointId + "-in")

}

}

for(const dimention of dimentionList){  //寸法を一つずつ取り出す

if(dimention.type ==="lengthZ" && !tangentIds.includes(dimention.toPointId)){ //寸法がZの長さか調べる

links.push({axis:"Z",fromId:dimention.fromPointId,toId:dimention.toPointId,add:dimention.value*dimention.way})
}

}

for(const shape of shapeList){

if(shape.type !== "cylinder" &&  shape.type !=="step" && shape.type !== "tepa" && shape.type !== "R" && shape.type !== "C"){

return{ok:false,error:"未対応の形状"} 


}

if(shape.type !== "R" && shape.type !== "C"){

points.push({id:shape.endPointId,X:null,Z:null,type:shape.type})

}
}

for(const dimention of dimentionList){

if(dimention.type ==="diameterX" || dimention.type === "endX"){
const point = points.find(one => one.id === dimention.toPointId)
point.X = dimention.value

}

}
//ここからはテーパごとの入れ物を作る
const tepas = []

for(const shape of shapeList){

if(shape.type === "tepa"){
  
  tepas.push({
    toId:shape.endPointId,
    direction:shape.direction,
    fromId:null,
    radius:null,
    zLength:null,
    angle:null,
    slantLength:null
    
  })
}  
  
}
// ここからはテーパの入れ物に、寸法の数字を入れる
for(const dimention of dimentionList){
  
const tepa =  tepas.find(one => one.toId === dimention.toPointId) 

if(tepa !== undefined){
  
  tepa.fromId = dimention.fromPointId
  
  if(dimention.type === "zLength"){
    
    tepa.zLength = dimention.value
    
  }else if(dimention.type === "angle"){
    
    tepa.angle = dimention.value
    
  } else if(dimention.type ==="slantLength"){
    
    tepa.slantLength = dimention.value
  }
  
}
}


//ここからは、寸法を調べ終えたかどうかを覚えておく入れ物を作る

const doneDimentions = new Set()

let changed =true

while(changed){

changed = false

for (const link of links){
  
  const fromPoint = points.find(one =>one.id=== link.fromId)
  
  const toPoint = points.find(one =>one.id=== link.toId)
  
  const axis = link.axis
  
  if(fromPoint[axis] !== null && toPoint[axis] === null){
    
    toPoint[axis] = fromPoint[axis] + link.add
    
    changed = true
    
  }else if(fromPoint[axis] === null && toPoint[axis] !== null){
    
    fromPoint[axis] = toPoint[axis] - link.add
    
    changed = true

}

if(fromPoint[axis] !== null && toPoint[axis] !== null && Math.abs(fromPoint[axis] +link.add - toPoint[axis])>0.001){
  
  return{ok:false,error:"値が合いません"}
  
}


}

for(const tepa of tepas){
  
  const fromPoint = points.find(one => one.id === tepa.fromId)
  
  const toPoint = points.find(one => one.id === tepa.toId)
  
  if(tepa.radius ===null && fromPoint.X !== null &&  toPoint.X !== null){
    
    tepa.radius = Math.abs(fromPoint.X - toPoint.X)/2
    
    changed = true
    
  }
  
  fillTepa(tepa)
  
  if(Number.isNaN(tepa.zLength) || Number.isNaN(tepa.radius)){
    
    return{ok:false,error:"値が合いません"}
  }
//ここからはテーパの長さが0の時に断る処理を作る
if((tepa.radius !== null && tepa.radius <= 0.001)||(tepa.zLength !== null && tepa.zLength <= 0.001)){

return{ok:false,error:"テーパの長さが0になります"}

}

//ここからはテーパのZ方向のつながりを作る
if(tepa.zLength !== null && tepa.zLinked !== true){

links.push({
axis:"Z",
fromId:tepa.fromId,
toId:tepa.toId,
add:-tepa.zLength
})

tepa.zLinked = true

changed = true

}
//ここからはテーパのX方向のつながりを作る
if(tepa.radius !== null && tepa.xLinked !== true){

let gap = tepa.radius * 2

if(tepa.direction ==="thin"){

gap = gap * -1

}
links.push({

axis:"X",
fromId:tepa.fromId,
toId:tepa.toId,
add:gap

})

tepa.xLinked = true

changed = true

}

}
//ここからは接点を指す寸法とそのRの大きさの寸法を探す
for(const dimention of dimentionList){

const roundNumber = shapeList.findIndex(one => one.type ==="R" && one.endPointId + "-in" === dimention.toPointId)

if(dimention.type ==="lengthZ" && roundNumber !== -1 && !doneDimentions.has(dimention)) {

const sizeDimention = dimentionList.find(one => one.toPointId === shapeList[roundNumber].endPointId)

//ここからは、Rの前の形とその形の向きを求める
const beforeShape = shapeList[roundNumber -1]

//ここからはRが一番最初の時は飛ばす
if(beforeShape === undefined){

continue
}

const beforeStartId = getStartId(shapeList,roundNumber-1,start.id)

const beforeFromPoint = points.find(one => one.id === beforeStartId)

const beforeToPoint = points.find(one => one.id ===beforeShape.endPointId)

const beforeTepa = tepas.find(one => one.toId ===beforeShape.endPointId)

const beforeDirection = getDirection(beforeShape,beforeFromPoint,beforeToPoint,beforeTepa)

//ここからは、Rの後の形と、その形の向きを求める
const afterShape = shapeList[roundNumber +1]

let afterDirection = [0,1]

if(afterShape !== undefined){


const afterToPoint = points.find(one => one.id === afterShape.endPointId)

const afterTepa = tepas.find(one => one.toId === afterShape.endPointId)

afterDirection = getDirection(afterShape,beforeToPoint,afterToPoint,afterTepa)
}

//ここからは、向きがそろったときに角から侵入接点までのずれを求める
if(beforeDirection === null || afterDirection === null){

continue
}


const outDirection = [-afterDirection[0],-afterDirection[1]]

const cutLength = getCutLength(beforeDirection,outDirection,sizeDimention.value)

const shiftZ = beforeDirection[0] * cutLength

//ここからは接点の寸法を角の点までのつながりに直して足す
if(!Number.isFinite(shiftZ)){
continue

}
links.push({axis:"Z", fromId:dimention.fromPointId, toId:beforeShape.endPointId, add:dimention.value * dimention.way - shiftZ})

doneDimentions.add(dimention)

changed = true

}
}

}
//ここからは足りないところの文を作る
let missing = ""

let count =0

for(const point of points){
//ここからは円筒部がZプラス方向に進むときに断る
if(point.type ==="cylinder"){

const before = points[count-1]

if(before.Z !== null && point.Z !== null && point.Z > before.Z){

return{ok:false,error:"値が合いません"}
}

}

if(point.X === null){

missing += "No." + count + "のX"

}

if(point.Z === null){

missing += "No." + count + "のZ"

}
//同じ位置の点が続くとき断る
if(point.X !== null && point.X <-0.001){
  
  return{ok:false,error:"計算結果Xがマイナスになる"}
}

count++

}

if(missing !== ""){

//ここからは足りない時の返事に下書きの印と点の一覧を足す
return{ok:false,draft:true,error:"寸法が足りません " + missing ,points:points}
}


const samePoint = points.some((point,number) => number > 0 && Math.abs(point.X - points[number -1].X) <= 0.001 && Math.abs(point.Z - points[number -1].Z) <= 0.001)

if(samePoint){
  
  return{ok:false,error:"同じ点の連続"}
}
//ここから段差が行ったあと戻るとき断る
for(let number = 2;number < points.length;number++){

const lastMove = points[number-1].X - points[number-2].X 

const nextMove = points[number].X - points[number-1].X 


if(points[number].type === "step" && points[number -1].type === "step" && lastMove * nextMove < 0){
  
  return{ok:false,error:"段差往復"}
}
}
//ここからは最後の形がRかCの時の下書きを作る
if(shapeList.every(one => one.type === "R" || one.type === "C")){

return{ok:false,draft:true,error:"RやCの次の形がありません",points:points}

}
//ここからはRやCの寸法と、角の点の場所を調べる
for(const shape of shapeList){

if(shape.type ==="R" || shape.type ==="C"){

const dimention = dimentionList.find(one => one.toPointId === shape.endPointId)

const cornerNumber = points.findIndex(one => one.id === dimention.fromPointId)

//ここからは角の点とその前後の点を取り出す
const beforePoint = cornerNumber === 0 ? {X:0,Z:points[cornerNumber].Z} : points[cornerNumber-1]

const cornerPoint = points[cornerNumber]

//ここからは最後の角の時に、断る代わりに下書きにする
const lastCorner = cornerNumber === points.length -1

const afterPoint = lastCorner ? {X:0,Z:cornerPoint.Z} : points[cornerNumber + 1]

const lastDraft = {ok:false,draft:true,error:"次の形がありません。このままだと、一番最後の角にRやCは付けられません",points:points}

//ここからは角の点から前の点・あとの点までの差を出す
const beforeZ = beforePoint.Z - cornerPoint.Z
const beforeRadius = (beforePoint.X - cornerPoint.X)/2
const afterZ = afterPoint.Z - cornerPoint.Z
const afterRadius = (afterPoint.X - cornerPoint.X)/2

//ここからは角から前の点、後の点までの長さと、２本の線の角度を出す
const beforeLength = Math.hypot(beforeZ,beforeRadius)
const afterLength = Math.hypot(afterZ,afterRadius)
const cosine = (beforeZ * afterZ + beforeRadius * afterRadius)/(beforeLength * afterLength)
const angle = Math.acos(cosine)

//ここからは角から接点までの長さを出す
let cutLength = dimention.value / Math.tan(angle/2)

if(dimention.type ==="C"){

if(Math.abs(angle - Math.PI/2) > 0.001){

return lastCorner ? lastDraft :{ok:false,error:"Cは直角の角にだけ付けられます"}

}

cutLength = dimention.value

}
//ここからはRやCを付けられない角と、大きすぎる場合を断る
if(Number.isNaN(angle) || angle < 0.001 || angle > Math.PI - 0.001){

return lastCorner ? lastDraft : {ok:false,error:"まっすぐな角、折り返しの角、長さ０の線の隣には、RやCを付けられません"}

}
const shortLength = Math.min(beforeLength,afterLength)

if(cutLength > shortLength + 0.001){

return lastCorner? lastDraft : {ok:false,error:"RかCが、隣の線より大きすぎます"}

}

//ここからは角から接点２つまでの位置を出す
const inZ = cornerPoint.Z + beforeZ / beforeLength * cutLength
const outZ = cornerPoint.Z + afterZ /afterLength * cutLength
const inX = cornerPoint.X + beforeRadius /beforeLength * cutLength *2
const outX = cornerPoint.X + afterRadius /afterLength * cutLength *2

//ここからは接点二つの点を作り、角の点と入れ替える
const inPoint = {id:shape.endPointId + "-in",X:inX,Z:inZ,type:shape.type + "start"}
const outPoint ={id:shape.endPointId + "-out",X:outX,Z:outZ,type:shape.type +"end"}

points.splice(cornerNumber,1,inPoint,outPoint)

//ここからはRの半径と中心と曲がる向きを、Rおわりの点に足す
if(shape.type ==="R"){

outPoint.radius = dimention.value

outPoint.centerZ = cornerPoint.Z + (beforeZ/beforeLength + afterZ/afterLength)*dimention.value/Math.sin(angle)
outPoint.centerX = cornerPoint.X + (beforeRadius/beforeLength + afterRadius/afterLength)*dimention.value/Math.sin(angle) *2

outPoint.turnRight = beforeZ * afterRadius - beforeRadius * afterZ > 0
}
}

}


return{ok:true,points:points}


};

//ここからはテーパの分かっていない数を埋める関数==============

function fillTepa(tepa){

let changed = true

while(changed){

changed = false

if(tepa.radius ===null && tepa.zLength !== null && tepa.angle !== null){

tepa.radius = tepa.zLength * Math.tan(tepa.angle * Math.PI / 180)

changed = true

} 

if(tepa.zLength === null && tepa.radius !== null && tepa.angle !== null){

tepa.zLength = tepa.radius /Math.tan(tepa.angle *Math.PI / 180)

changed = true

}
//ここからは斜面の長さを使って、残りを出す規則を作る
if(tepa.radius === null && tepa.slantLength !== null && tepa.zLength !== null){

tepa.radius = Math.sqrt(tepa.slantLength * tepa.slantLength - tepa.zLength * tepa.zLength)

changed = true

}

if(tepa.zLength === null && tepa.slantLength !== null && tepa.radius !== null){

tepa.zLength = Math.sqrt(tepa.slantLength * tepa.slantLength - tepa.radius * tepa.radius)

changed = true

}
//ここからは斜面の長さと角度を測って、残りを出す規則を作る
if(tepa.zLength ===null && tepa.slantLength !== null && tepa.angle !== null){

tepa.zLength = tepa.slantLength * Math.cos(tepa.angle * Math.PI / 180)

changed = true

}

if(tepa.radius === null && tepa.slantLength !== null && tepa.angle !== null){

tepa.radius = tepa.slantLength * Math.sin(tepa.angle * Math.PI / 180)

changed = true

}


}

};
//ここからは計算結果を一覧と図に見せる関数を作る==============
function showResult(check) {
  
  showList(check.points)
  
  const drawPoints = check.draft === true ? [] : check.points
  
  showSvg(drawPoints)
}

//形状追加=============================

function addShape(){

const start = readStartCoordinates()
    const shapeType = shapeTypeSelect.value
    //ここからは編集中の形を探す
const editTarget = shapes.find(one => one.id === editingShapeId)

const shapeId= editTarget === undefined ? "shape-" + nextShapeId : editTarget.id //形状ID
    const endPointId = editTarget === undefined ? "point-" + nextPointId  : editTarget.endPointId//終点ID
const dimentionId="dimention-" + nextDimentionId //寸法ID
let fromPointId

if(shapes.length===0){
fromPointId= "point-0"
}else{

fromPointId= shapes[shapes.length-1].endPointId

//ここからはRかCのあとなら、1つ前の形の終点から測る

if(shapes[shapes.length-1].type === "R" || shapes[shapes.length-1].type === "C"){

fromPointId = getStartId(shapes,shapes.length,"point-0")
}
}

    if (editTarget !== undefined) {

        fromPointId = getStartId(shapes,shapes.indexOf(editTarget),"point-0")
    }

const list = []

if(start === undefined){
return
}

const shapeData={id:shapeId,type:shapeType,endPointId:endPointId}


if (shapeType === "cylinder") {
  
  const move = document.getElementById('cylinderLength').valueAsNumber
  const kind = document.getElementById('lengthKind').value
  
  if(kind === "part"){

 if (!Number.isFinite(move) || move <=0 ) {
    
    alert("0より大きい数字にして")
    return
    
  }
  
  const dimentionData = { id: dimentionId, type: "lengthZ", value: move, fromPointId: fromPointId, toPointId: endPointId,way:-1}

list.push(dimentionData) //今のIDの情報を形状配列と寸法配列に入れる

}
  //ここからは基準からの長さの寸法を作る
const baseLength = document.getElementById("baseLength").valueAsNumber
const basePointId = document.getElementById("basePoint").value

if(Number.isFinite(baseLength)){

if(baseLength <=0){

alert("0より大きい数字にして")
return
}

const baseDimentionId = "dimention-" + (nextDimentionId + list.length)

const baseData = {id: baseDimentionId, type:"lengthZ" ,value:baseLength ,fromPointId:basePointId ,toPointId:endPointId,way:-1}

list.push(baseData)

}
 
  
}else if (shapeType ==="step" ){

const endXinput = document.getElementById('stepEnd')

const endXvalue = endXinput.value

if (endXvalue ==="") {
  
  alert("値を入力してください")
  return
  
}

const endX = Number(endXvalue)

if (endX < 0) {
  
  alert("0より大きい値にして")
return
  
}

const dimentionData = {
  id:dimentionId,type:"diameterX",value:endX,fromPointId:fromPointId,toPointId:endPointId
}

list.push(dimentionData)
}else if(shapeType ==="tepa"){  
// ここからはテーパの入力を読んで調べる処理をつくる
  
  let kind1 = document.getElementById("tepaKind1").value
    let value1 = document.getElementById("tepaValue1").valueAsNumber
    let kind2 = document.getElementById("tepaKind2").value
    let value2 = document.getElementById("tepaValue2").valueAsNumber

    if (kind1 === "fullAngle") {

        kind1 = "angle"
        value1 = value1/2
    }

    if (kind2 === "fullAngle") {

        kind2 = "angle"
        value2 = value2/2
    }
  
  if (!Number.isFinite(value1) || !Number.isFinite(value2) || (kind1 === "endX" ? value1 < 0 : value1 <= 0) || (kind2 === "endX" ? value2 <0 : value2 <= 0 ))  {
    
    alert("0より大きい数字にして")
    return
  }
  
  if (kind1 ===kind2) {
    
    alert("寸法1と寸法2の種類を変えて")
    return
  }
//ここからはテーパの角度が90以上の時に断る処理を作る
if((kind1 === "angle" && value1 >= 90) || (kind2 === "angle" && value2 >= 90)){

alert("角度は90より小さくして")
return

}
  
  // ここからはテーパの形と寸法を保存用にまとめる処理をつくる
  shapeData.direction = document.getElementById('tepaDirection').value
  
  const dimentionData1 = {id:dimentionId ,type:kind1,value:value1,fromPointId:fromPointId,toPointId:endPointId}
  
  list.push(dimentionData1)
  
  const dimentionId2 = "dimention-" +(nextDimentionId + list.length)
  
  const dimentionData2 = {id:dimentionId2 ,type:kind2,value:value2,fromPointId:fromPointId,toPointId:endPointId}

  list.push(dimentionData2)
}else if(shapeType ==="R"){
  
  const size = document.getElementById('roundSize').valueAsNumber
  
  if(!Number.isFinite(size)|| size <=0){
    
    alert("0より大きい数字にして")
    return
  }
// ここからはRを付けられる場所か調べる

if (shapes.length > 0 && editingShapeId === null && (shapes[shapes.length -1].type ==="R" || shapes[shapes.length -1].type ==="C")){
  
  alert("RやCの後にはつけられません")
  return
  
}
// ここからはRの寸法を作る
const dimentionData = {
  id:dimentionId,
  type:"radius",
  value:size,
  fromPointId:fromPointId,
  toPointId:endPointId
  
}

list.push(dimentionData)
//ここからは、接点までのZ長さがあれば読んで調べる
const tangentInput = document.getElementById("tangentLength")

if(tangentInput !== null){

if(tangentInput.valueAsNumber <=0){

alert("0より大きい数字にして")
return
}
//ここからは、接点までのZ長さが入っていれば寸法を作って足す
const tangentLength = tangentInput.valueAsNumber

//ここからは一番最初のRに接点までのZ長さが入っていたら断る
if(Number.isFinite(tangentLength) && fromPointId === "point-0"){

alert("一番最初のRには、接点までのZ長さは入れられません")
return
}

if(Number.isFinite(tangentLength)){

const tangentDimentionId = "dimention-" + (nextDimentionId + list.length)

const tangentData = {id:tangentDimentionId,
type:"lengthZ",
value:tangentLength,
fromPointId:"point-0",
toPointId:endPointId + "-in",
way:-1
}
list.push(tangentData)

}

}

// ここからはCの大きさを読んで調べる
} else if(shapeType ==="C") {
  
const size = document.getElementById('cutSize').valueAsNumber

if (!Number.isFinite(size) || size <= 0) {
  
  alert("0より大きい数字にして")
  return
}

// ここからはCを付けられる場所か調べる

if (shapes.length >0 &&editingShapeId === null &&(shapes[shapes.length - 1].type === "R" || shapes[shapes.length - 1].type === "C")){
  
  alert("RやCの後にはつけられません")
  return
  
}
// ここからはCの寸法を作る
const dimentionData = {
  id: dimentionId,
  type: "C",
  value: size,
  fromPointId: fromPointId,
  toPointId: endPointId
  
}

list.push(dimentionData)


}else {
alert("未対応")
return

}
const testShapes= editTarget === undefined ? shapes.concat(shapeData): shapes.map(one => one.id === shapeId ? shapeData : one)
const testDimentions = dimentions.filter(one => one.toPointId !== endPointId && one.toPointId !== endPointId + "-in").concat(list)

const check = calculateProfile(start,testShapes,testDimentions)

if(check.ok === false){
alert(check.error)

//ここからは足りないだけの時は登録を続ける処理を作る
if(check.draft !== true){

return

}

}

//ここからは結果を本番の一覧に反映する
    shapes.length = 0
    shapes.push(...testShapes)
    dimentions.length = 0
    dimentions.push(...testDimentions)

    if (editTarget === undefined) {
        nextShapeId++
        nextPointId++

    } else {

        endEdit()
    }





nextDimentionId += list.length


// ここからは下書きのときは図を空にする処理をつくる
showResult(check)

showShapes()//形状一覧を見せる

//ここからは基準の点の選択肢を作り直す
showShapeFields()

};

//ここからは始点を変えた時の関数
function changeStart(){

if(shapes.length === 0){

beforeStartX = startXinput.value

beforeStartZ = startZinput.value

return

}
//ここからは始点を読んで計算しなおす
const start = readStartCoordinates()

if(start === undefined){

restoreStartFields()
return

}
const check = calculateProfile(start,shapes,dimentions)

//ここからは計算結果を調べて一覧と図を直す
if(check.ok ===false && check.draft !==true){

alert(check.error)

restoreStartFields()
return
}
beforeStartX = startXinput.value
beforeStartZ = startZinput.value

showResult(check)

};

//ここからは始点の欄を前の値に戻す関数を作る
function restoreStartFields(){

startXinput.value = beforeStartX
startZinput.value = beforeStartZ

}
//ここからは登録済みの形をすべて削除する関数============================
function clearAll(){

if(shapes.length === 0 || !confirm("すべて削除しますか？")){
return

}
shapes.length = 0
dimentions.length = 0
selectedShapeId = null

endEdit()
showResult({points:[]})
showShapes()
showShapeFields()


}

//ここからは選んだ形を上下に並べ替える関数===============
function moveShape(way){

const number = shapes.findIndex(one => one.id ===selectedShapeId)
const nextNumber = number+way
if(number <= -1 || nextNumber <0 || nextNumber >= shapes.length){

return

}
//ここからはコピーで入れかえて計算し直す 
const start = readStartCoordinates()

if(start === undefined){
  
  return
}
const testShapes = shapes.slice()
const testDimentions = dimentions.map(one=>({...one}))

const moving = testShapes[number]

testShapes[number] = testShapes[nextNumber]

testShapes[nextNumber] = moving

    //ここからはRやCの角がずれる並びを断る
    for (const shape of testShapes) {

        const beforeId = getStartId(shapes, shapes.indexOf(shape), "point-0")
        const afterId = getStartId(testShapes, testShapes.indexOf(shape), "point-0")

        

for(const one of testDimentions){
    
    if (one.toPointId === shape.endPointId && one.type !== "diameterX" && one.fromPointId === beforeId && beforeId !== afterId) {
        
        one.fromPointId = afterId
        
        
    }
}
     
    }

const check = calculateProfile(start,testShapes,testDimentions)
//ここからは計算結果を調べて一覧と図に反映する  
if(check.ok === false && check.draft !==true){
  alert(check.error)
  return
    }
    
        //ここからは並び替えで困らないようにする
    if (check.draft === true && calculateProfile(start,shapes,dimentions).draft !== true ){

        alert("座標の位置が決まらなくなるので、並び替えできません")
        return
    }
shapes.length = 0

shapes.push(...testShapes)

dimentions.length = 0
    dimentions.push(...testDimentions)

showResult(check)
showShapes()
showShapeFields()

    if (editingShapeId !== null) {

        startEdit(editingShapeId)
    }

}
//ここからは選んだ形を1つ削除する関数
function deleteShape(targetId){

const target = shapes.find(one => one.id === targetId)

if(target === undefined){

return

}

const used = dimentions.some(one => one.toPointId !== target.endPointId && one.toPointId !== target.endPointId + "-in" && one.fromPointId === target.endPointId)

if(used){

alert("他の形がこの点を使っているので削除できません")
return

}
//ここからはコピーから消して計算し直す
const testShapes = shapes.filter(one => one.id !== targetId)
const testDimentions = dimentions.filter(one => one.toPointId !== target.endPointId && one.toPointId !== target.endPointId + "-in")
const start = readStartCoordinates()
if(start === undefined){
return

}
const check = testShapes.length === 0 ? {ok:true,points:[]} : calculateProfile(start,testShapes,testDimentions)

if(check.ok === false && check.draft !== true){
alert(check.error)
return
}
//ここからは削除した結果を一覧と図に反映する
shapes.length = 0
shapes.push(...testShapes)

dimentions.length = 0
dimentions.push(...testDimentions)

if(selectedShapeId === targetId){

selectedShapeId = null


    }
if(editingShapeId === targetId){

    endEdit()

}
showResult(check)
showShapes()
    showShapeFields()

    //ここからは編集中の入力欄を残す
    if (editingShapeId !== null) {

        startEdit(editingShapeId)
   }

}
//ここからは選んだ形の編集を始める関数==================
function startEdit(targetId){

const target = shapes.find(one => one.id === targetId)

if(target === undefined){

return
}

editingShapeId = target.id

shapeTypeSelect.value = target.type

shapeTypeSelect.disabled = true

showShapeFields()

addShapeButton.textContent ="変更を保存"

//ここからは今の寸法の値を入力欄に入れる
const targetDimentions = dimentions.filter(one => one.toPointId === target.endPointId || one.toPointId === target.endPointId + "-in")

if(target.type === "cylinder"){

const startId = getStartId(shapes,shapes.indexOf(target),"point-0")

const part = targetDimentions.find(one => one.fromPointId === startId)

const base = targetDimentions.find(one => one !== part)

document.getElementById("lengthKind").value = part === undefined ? "none" : "part"

document.getElementById("cylinderLength").value = part === undefined ? "" : part.value

if(base !== undefined){

document.getElementById("basePoint").value = base.fromPointId
document.getElementById("baseLength").value = base.value
}

}else if(target.type === "step"){
//ここからは段差とテーパの値を入力欄に入れる
document.getElementById("stepEnd").value = targetDimentions[0].value

}else if(target.type === "tepa"){

document.getElementById("tepaKind1").value = targetDimentions[0].type
document.getElementById("tepaValue1").value = targetDimentions[0].value
document.getElementById("tepaKind2").value = targetDimentions[1].type
document.getElementById("tepaValue2").value = targetDimentions[1].value
document.getElementById("tepaDirection").value = target.direction

}else if(target.type === "R"){
//ここからはRとCの値を入力欄に入れる
document.getElementById("roundSize").value = targetDimentions[0].value

const tangent = targetDimentions.find(one => one.type === "lengthZ")

document.getElementById("tangentLength").value = tangent === undefined ? "" : tangent.value

}else if(target.type === "C"){

document.getElementById("cutSize").value = targetDimentions[0].value

}

};

//ここからは編集モードを解除する関数======================
function endEdit(){

editingShapeId = null

shapeTypeSelect.disabled = false

addShapeButton.textContent = "+ この形状を登録"
};

//点の一覧を文字にする================================

function showList(points){

const box = document.getElementById("coordinateList")

box.replaceChildren()

let count = 0

for(const point of points){

const line = document.createElement("tr")
const numberBox =document.createElement("td")
const nameBox = document.createElement("td")
const xBox = document.createElement("td")
const zBox = document.createElement("td")
const noteBox = document.createElement("td")

numberBox.textContent = count

const tag = document.createElement("span")

tag.textContent = names[point.type]

tag.classList.add("tag",point.type)

nameBox.append(tag)

//ここからはXとZの欄の文字を作る
if(point.X === null){

xBox.textContent ="未定"

}else{

xBox.textContent = point.X.toFixed(3)

}

if(point.Z === null){

zBox.textContent ="未定"

}else{

zBox.textContent = point.Z.toFixed(3)

}


//ここからは備考を作る
let cornerId = point.id

if(point.type === "Rstart" || point.type === "Cstart"){

cornerId = dimentions.find(one => one.toPointId + "-in" === point.id).fromPointId
}

const found = dimentions.filter(one => one.toPointId === point.id || one.toPointId === cornerId)

if(found.length === 0 && point.type !=="Rstart" && point.type !=="Cstart"){

noteBox.textContent = "-"


}

for(const dimention of found){

const noteLine = document.createElement("div")

if (dimention.type === "lengthZ"){

noteLine.textContent = "長さ" + dimention.value.toFixed(3)

}else if(dimention.type === "diameterX"){

noteLine.textContent = "直径" + dimention.value.toFixed(3)

}
//ここからはテーパの備考を出す
if(dimention.type === "zLength" || dimention.type === "angle" || dimention.type === "endX"){

noteLine.textContent = labels[dimention.type] + dimention.value.toFixed(3)

}

if(dimention.type === "angle"){

noteLine.textContent += "°"
}

noteBox.append(noteLine)
}


if(point.type ==="Rstart" || point.type === "Cstart"){

    const size = dimentions.find(one => point.id === one.toPointId + "-in")

    const sizeLine = document.createElement("div")

    sizeLine.textContent = labels[size.type] + size.value.toFixed(3)

    noteBox.prepend(sizeLine)

}

line.append(numberBox,nameBox,xBox,zBox,noteBox)

//ここからはR終わりの備考に中心を出す
if(point.type ==="Rend"){

noteBox.textContent = "中心 X" + point.centerX.toFixed(3) +" Z" + point.centerZ.toFixed(3)
}

box.append(line)

count++

}

};


//形状一覧を見せる===============================
function showShapes(){

const shapeList = document.getElementById('shapeList')
shapeList.replaceChildren()

    //ここからは現在の選択に形の名前を出す
    const pickName = document.getElementById('pickName')
    pickName.textContent = "なし"
pickName.classList.remove("picked")

let count =1

for(const shape of shapes){

const line = document.createElement("div")
const numberBox = document.createElement("span")
const tag = document.createElement("span")

line.classList.add("item")

if(shape.id === selectedShapeId){

    line.classList.add("now")



    pickName.textContent = "No." + count + " " + names[shape.type]

    pickName.classList.add("picked")

}
line.addEventListener("click",() =>{

selectedShapeId = shape.id
showShapes()

})


numberBox.classList.add("number")
numberBox.textContent = count
tag.textContent = names[shape.type]
    tag.classList.add("tag", shape.type)

    const sizeBox = document.createElement("span")
    sizeBox.classList.add("size")

    for (const dimention of dimentions.filter(one => one.toPointId === shape.endPointId)) {

        const sizeLine = document.createElement("div")

        sizeLine.textContent = labels[dimention.type] + dimention.value.toFixed(3)

        if (dimention.type === "angle") {

            sizeLine.textContent += "°"
        }

        sizeBox.append(sizeLine)
    }
    if (shape.type === "tepa") {

        const wayLine = document.createElement("div")
        wayLine.textContent = shape.direction === "thin" ? "(減径)" : "(増径)"
        sizeBox.append(wayLine)
    }

//ここからは削除ボタンをつくる
const deleteButton = document.createElement("button")
deleteButton.textContent ="削除"

deleteButton.addEventListener('click',(event) => {

event.stopPropagation()

deleteShape(shape.id)
})
    //ここからは編集ボタンを作る
    const editButton = document.createElement("button")
    editButton.textContent = "編集"
    editButton.addEventListener("click", (event) => {

        event.stopPropagation()

        startEdit(shape.id)

    })

line.append(numberBox,tag,sizeBox,editButton,deleteButton)
shapeList.append(line)
count++

}
showSelected()

};


//図を描く===============================================

function showSvg(points){

    lastPoints = points

const path = document.getElementById('profilePath')

let text = ""

for(const point of points){

const x = point.Z
const y = -point.X /2

if(text ===""){

text = `M ${x} 0 L ${x} ${y}`

}else if(point.type ==="Rend"){

let sweep = 0

if(point.turnRight ===true){

sweep = 1

}

text += `A ${point.radius} ${point.radius} 0 0  ${sweep} ${x} ${y}`


}else{

text += `L ${x} ${y}`

}

}

    if (points.length > 0) {

        text += `L ${points[points.length -1].Z} 0`
}

path.setAttribute("d",text)

    fitSvg()
showSelected()

};

//図を枠に合わせる======================
function fitSvg(){

const svg = document.getElementById('profileSvg')
const path = document.getElementById('profilePath')
const box = path.getBBox()


const size = Math.max(box.width+20,(box.height*1.3+20)*1.5)/60

svg.setAttribute("viewBox",`${box.x- size *6} ${box.y-size *6} ${box.width+size*12} ${box.height*1.3+size*8}`)

drawPoints()

};

//ここからは今の表示サイズに合わせて赤点と番号を書く===============
function drawPoints(){

const svg = document.getElementById('profileSvg')

//ここからは図の点に赤い丸を付ける
svg.querySelectorAll('circle,text,.guide').forEach(old => old.remove())

const view = svg.viewBox.baseVal

if(view.width === 0 || view.height === 0) return

const size = Math.max(view.width,view.height *1.5)/100

let lastY

const placed = []

for(const point of lastPoints){

const dot = document.createElementNS('http://www.w3.org/2000/svg','circle')

dot.setAttribute("cx",point.Z)

dot.setAttribute("cy",-point.X/2)

dot.setAttribute("r",size)

dot.setAttribute("fill","#DC2626")

svg.append(dot)

//ここからは番号がマルやほかの番号に隠れない場所を探す
const spots = [[-2,-1],[-2,4.5],[-6,-1],[-6,4.5]]

const spot = spots.find(one => {

const x = point.Z + size* one[0]

const y = -point.X/2 + size * one[1]

const onDot = lastPoints.some(other =>other.Z >x - size*3 && other.Z < x + size && -other.X/2 >y - size *3.4 && -other.X/2 < y + size*0.6)

const onNumber = placed.some(old => Math.abs(old[0] -x) < size* 3 && Math.abs(old[1]-y)<size*3)

return !onDot && !onNumber
}) || spots[0]


const labelX = point.Z + size * spot[0]

lastY = -point.X/2 + size*spot[1]
placed.push([labelX,lastY])
//ここからは点に番号を付ける
const label = document.createElementNS('http://www.w3.org/2000/svg','text')


label.setAttribute("x",labelX)
label.setAttribute("y",lastY)

label.setAttribute("font-size",size*3.5)

label.setAttribute("text-anchor","end")

label.setAttribute("fill","#DC2626")

label.textContent = lastPoints.indexOf(point)

//ここからは番号と点を赤い線でつなぐ
const line = document.createElementNS('http://www.w3.org/2000/svg','path')

line.setAttribute("class","guide")
line.setAttribute("d",`M ${point.Z} ${-point.X/2} L ${labelX} ${lastY-size}`)
line.setAttribute("stroke","#DC2626")
line.setAttribute("stroke-width",size/4)
svg.append(line)

svg.append(label)


}

};

//ここからは選んだ形の紫の線を出す
function showSelected() {

    const path = document.getElementById('selectedPath')

    const number = shapes.findIndex(one => one.id === selectedShapeId)

    let text = ""

//ここからは選んだ座標一覧の行に色を付ける
    const lines = document.getElementById('coordinateList').children

    for (const line of lines) {

        line.classList.remove("pickedLine")

}

    if (number !== -1 && lastPoints.length > 0) {

        const from = lastPoints[number]

        const to = lastPoints[number + 1]

        text = `M ${from.Z} ${-from.X / 2} L ${to.Z} ${-to.X / 2}`

        //ここからはＲの形を丸い線にする
        if (to.type === "Rend") {

            let sweep = 0

            if (to.turnRight === true) {

                sweep =1
            }

            text = `M ${from.Z} ${-from.X /2} A ${to.radius} ${to.radius} 0 0 ${sweep} ${to.Z} ${-to.X /2}`
        }
        lines[number + 1].classList.add("pickedLine")

        if (to.type === "Rend" || to.type === "Cend") {

            lines[number].classList.add("pickedLine")
        }

    }

    path.setAttribute("d",text)
};

//タブの切り替え==================================
function showTab(tab,page){

makeTab.classList.remove("now")

listTab.classList.remove("now")

makePage.hidden = true
drawPage.hidden = true;
listPage.hidden = true;

tab.classList.add("now")
page.hidden = false

if(page === listPage){

drawPage.hidden = false
}

fitSvg()

};

//形状に応じた入力欄表示================================

function showShapeFields(){

const shapeType = shapeTypeSelect.value
shapeNote.textContent = notes[shapeType]

//古い入力欄を残さない
shapeFields.replaceChildren()

if(shapeType==="cylinder"){

const label = document.createElement("label")
const input = document.createElement("input")

label.textContent = "この外径の長さ(Z)"
label.htmlFor = "cylinderLength"
input.type = "number"
input.id = "cylinderLength"

shapeFields.append(label,input)

const kindLabel = document.createElement('label')
const kindSelect = document.createElement('select')
const partOption = document.createElement("option")
const noneOption = document.createElement("option")

kindLabel.textContent = "この外径の長さは図面にある？"
kindLabel.htmlFor = "lengthKind"

kindSelect.id = "lengthKind"

partOption.value = "part"
partOption.textContent = "ある(直接入力)"

noneOption.value = "none"
noneOption.textContent = "ない(全長などから逆算)"

kindSelect.append(partOption,noneOption)

shapeFields.append(kindLabel,kindSelect)

//ここからは基準の点の選択肢を作る
const baseLabel = document.createElement('label')
const baseSelect = document.createElement('select')

baseLabel.textContent ="累積・全長を入れる場合：どこから？"
baseLabel.htmlFor = 'basePoint'

baseSelect.id ="basePoint"

baseSelect.append(new Option("始点(Z0)","point-0"))

let count =1

for(const shape of shapes){

//RかCの時は選択肢に入れない
if(shape.type !=="R" && shape.type !== "C"){

baseSelect.append(new Option("No." + count,shape.endPointId))

}

count++
}

shapeFields.append(baseLabel,baseSelect)

//ここからは基準からの長さの選択肢を作る
const lengthLabel = document.createElement('label')
const lengthInput = document.createElement('input')

lengthLabel.textContent = "そこからのZ寸法(全長・累積/任意)"

lengthLabel.htmlFor ="baseLength"

lengthInput.type = "number"

lengthInput.id = "baseLength"

shapeFields.append(lengthLabel,lengthInput)

}else if(shapeType==="step"){

const label = document.createElement("label")
const input = document.createElement("input")

label.textContent = "削り終わりの直径(X)"
label.htmlFor = "stepEnd"
input.type = "number"
input.id = "stepEnd"

shapeFields.append(label,input)



}else if(shapeType==="tepa"){
//ここからはテーパの入力欄を作る
{
const kindLabel = document.createElement('label')
kindLabel.textContent = "わかっている寸法①"
kindLabel.htmlFor = "tepaKind1"

const kindSelect = document.createElement('select')
kindSelect.id = "tepaKind1"

kindSelect.append(new Option("Z長さ","zLength"))
kindSelect.append(new Option("終わりの直径","endX"))
kindSelect.append(new Option("片側角度","angle"))
kindSelect.append(new Option("全角角度(テーパ角)","fullAngle"))
kindSelect.append(new Option("斜面実長","slantLength"))

shapeFields.append(kindLabel,kindSelect)

const valueLabel = document.createElement('label')
valueLabel.textContent = "数値①"

valueLabel.htmlFor="tepaValue1"

const valueInput = document.createElement('input')
valueInput.type = "number"
valueInput.id = "tepaValue1"

shapeFields.append(valueLabel,valueInput)
}
//ここからは寸法2の欄を作る

{
const kindLabel = document.createElement('label')
kindLabel.textContent = "わかっている寸法②"
kindLabel.htmlFor = "tepaKind2"

const kindSelect = document.createElement('select')
kindSelect.id = "tepaKind2"

kindSelect.append(new Option("Z長さ","zLength"))
kindSelect.append(new Option("終わりの直径","endX"))
        kindSelect.append(new Option("片側角度", "angle"))
        kindSelect.append(new Option("全角角度","fullAngle"))
kindSelect.append(new Option("斜面実長","slantLength"))

shapeFields.append(kindLabel,kindSelect)

const valueLabel = document.createElement('label')
valueLabel.textContent = "数値②"

valueLabel.htmlFor="tepaValue2"

const valueInput = document.createElement('input')
valueInput.type = "number"
valueInput.id = "tepaValue2"

shapeFields.append(valueLabel,valueInput)
}
//ここからは直径の変わり方の欄を作る
const dimentionLabel = document.createElement('label')

dimentionLabel.textContent = "テーパの向き"

dimentionLabel.htmlFor = "tepaDirection"

const directionSelect = document.createElement('select')
directionSelect.id = "tepaDirection"

directionSelect.append(new Option("増径(太くなる)","thick"))
directionSelect.append(new Option("減径(細くなる)","thin"))

shapeFields.append(dimentionLabel,directionSelect)
  
}else if(shapeType === "R"){//ここからはRの入力欄を作る

const label = document.createElement('label')
const input = document.createElement('input')

label.textContent = "Rの大きさ(半径)"
label.htmlFor ="roundSize"

input.type = "number"
input.id ="roundSize"

shapeFields.append(label,input)

//ここからは、始点から侵入接点までのZ長さの入力欄を作る
const tangentLabel = document.createElement('label')
const tangentInput = document.createElement('input')
 
tangentLabel.textContent ="始点～R始まりまでのZ寸法(任意)"
tangentLabel.htmlFor = "tangentLength"
tangentInput.type ="number"
tangentInput.id ="tangentLength"

shapeFields.append(tangentLabel,tangentInput)

}else if(shapeType ==="C"){
  
const label = document.createElement('label')
const input = document.createElement('input')

label.textContent = "C面取り量"
label.htmlFor ="cutSize"

input.type = "number"
input.id ="cutSize"

shapeFields.append(label,input)


}

};

shapeTypeSelect.addEventListener("change",showShapeFields);
addShapeButton.addEventListener('click',addShape);
makeTab.addEventListener("click",() => showTab(makeTab,makePage))
listTab.addEventListener("click",() => showTab(listTab,listPage))
startXinput.addEventListener("change",() => changeStart())
startZinput.addEventListener("change",() => changeStart())
clearButton.addEventListener("click",()=>clearAll())
upButton.addEventListener('click',()=> moveShape(-1))
downButton.addEventListener('click',() =>moveShape(1))

//ここからは保存の関数===============
function saveFile(){

const fileName = prompt("ファイルの名前")

if(fileName === null || fileName === ""){
return
}
//ここからはファイルに保存する
const data ={

startX : startXinput.value,
startZ :startZinput.value,
shapes: shapes,
dimentions : dimentions,
nextShapeId : nextShapeId,
nextPointId : nextPointId,
nextDimentionId: nextDimentionId
}
const file = new Blob([JSON.stringify(data)])

const link = document.createElement("a")

link.href = URL.createObjectURL(file)

link.download = fileName + ".json"

link.click()
};

//ここからはファイルを開く関数======================
async function openFile(file){

let data

try{

data = JSON.parse(await file.text())
}catch(error){

alert("このファイルは開けません")
return

}

if(!Array.isArray(data.shapes) || !Array.isArray(data.dimentions)){

alert("このファイルは開けません")
return
}
//ここからは始点を入れて計算する
startXinput.value = data.startX
startZinput.value = data.startZ

const start = readStartCoordinates()

if(start === undefined){

restoreStartFields()
return
}

const check = data.shapes.length === 0 ? {ok:true,points:[]} : calculateProfile(start,data.shapes,data.dimentions)

if(check.ok === false && check.draft !== true){

alert(check.error)
restoreStartFields()
return
}

//ここからは一覧と図を入れ替える
shapes.length =0
shapes.push(...data.shapes)

dimentions.length =0
dimentions.push(...data.dimentions)

nextShapeId = data.nextShapeId
nextPointId = data.nextPointId
nextDimentionId = data.nextDimentionId
beforeStartX = startXinput.value
beforeStartZ = startZinput.value

selectedShapeId = null
endEdit()
showResult(check)
showShapes()
showShapeFields()

};

document.getElementById("saveButton").addEventListener("click",() => saveFile())

//ここからは開くボタンをつなぐ
const fileInput = document.createElement('input')

fileInput.type = "file"
fileInput.accept = ".json"
fileInput.addEventListener("change",() => {
    
    if(fileInput.files.length >0){
        
        openFile(fileInput.files[0])
    }
    fileInput.value = ""
    
})

document.getElementById('openButton').addEventListener("click",() =>{
    
    if(shapes.length >0 && !confirm("今の形は消えます")){
        
        return
    }
    fileInput.click()
})

//初期選択の円筒部に対応する入力欄表示

//ここからは図を拡大・移動する仕事を作る
const profileSvg = document.getElementById("profileSvg")

const fingers = new Map()

function fingerGap(){

const list = [...fingers.values()]

return Math.hypot(list[0].x - list[1].x,list[0].y - list[1].y)
}
profileSvg.addEventListener("pointerdown",(event) =>{

fingers.set(event.pointerId,{x:event.clientX,y:event.clientY})

profileSvg.setPointerCapture(event.pointerId)
})

profileSvg.addEventListener("pointerup",(event) => fingers.delete(event.pointerId))

profileSvg.addEventListener("pointermove",(event) => {
    
    const finger = fingers.get(event.pointerId)
    
    if(finger === undefined){
        
        return
    }
    
    const box = profileSvg.viewBox.baseVal
    
    const scale = Math.min(profileSvg.clientWidth/box.width,profileSvg.clientHeight/box.height)
    
    if(fingers.size ===1){
        
        box.x -= (event.clientX -finger.x)/scale
        
        box.y -= (event.clientY -finger.y)/scale
    }
    
if(fingers.size === 2){

const oldGap = fingerGap()

finger.x = event.clientX
finger.y = event.clientY

const ratio = fingerGap() / oldGap

const centerX = box.x + box.width/2

const centerY = box.y + box.height/2

box.width /= ratio

box.height /= ratio

box.x = centerX - box.width/2

box.y = centerY -box.height/2

drawPoints()
}
    finger.x = event.clientX
    finger.y = event.clientY
    
})

profileSvg.addEventListener("pointercancel",(event) => fingers.delete(event.pointerId))

profileSvg.addEventListener("dblclick",(event) =>fitSvg())

profileSvg.addEventListener("wheel",(event) =>{

event.preventDefault()
const box = profileSvg.viewBox.baseVal

const ratio = event.deltaY < 0? 1.15:1/1.15

const centerX = box.x + box.width /2
const centerY = box.y + box.height/2

box.width /= ratio
box.height /= ratio

box.x = centerX - box.width /2
box.y = centerY - box.height/2

drawPoints()
},{passive:false})

showShapeFields();
showTab(makeTab,makePage)
