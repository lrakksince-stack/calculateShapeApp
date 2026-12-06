//部品取得 

const startXinput = document.getElementById('startX')
const startZinput = document.getElementById('startZ')

const shapeTypeSelect=document.getElementById('shapeType')
const shapeFields = document.getElementById('shapeFields')
const shapeNote = document.getElementById('shapeNote')

const addShapeButton = document.getElementById('addShapeButton')

const makeTab = document.getElementById('makeTab')
const drawTab = document.getElementById('drawTab')
const listTab = document.getElementById('listTab')

const makePage = document.getElementById('makePage')
const drawPage = document.getElementById('drawPage')
const listPage = document.getElementById('listPage')

const shapes=[]
const dimentions=[]

let nextShapeId=1
let nextPointId=1
let nextDimentionId=1

const names ={start:"始点",cylinder:"円筒部",step:"段差",tepa:"テーパ",R:"R",C:"C"}
const notes ={cylinder:"現在の直径で、Z方向に長さを加工します",step:"今のZの位置で、直径を変えます",tepa:"斜めの線で、直径を変えながら加工します",R:"前の形の終わりの角を、丸くします",C:"前の形の終わりの角を、45°で面取りします"}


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



//登録済み形状を始点から計算==========================

function calculateProfile(start,shapeList,dimentionList){

const points=[{id:start.id,X:start.X,Z:start.Z,type:"start"}]

const links = []
let previousId = start.id

for(const shape of shapeList){ //形の一覧と寸法一覧から天童市の繋がりの一覧を作る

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

for(const dimention of dimentionList){  //寸法を一つずつ取り出す

if(dimention.type ==="lengthZ"){ //寸法がZの長さか調べる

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

}
//ここからは足りないところの文を作る
let missing = ""

let count =0

for(const point of points){

if(point.X === null){

missing += "No." + count + "のX"

}

if(point.Z === null){

missing += "No." + count + "のZ"

}

count++

}

if(missing !== ""){

//ここからは足りない時の返事に下書きの印と点の一覧を足す
return{ok:false,draft:true,error:"寸法が足りません " + missing ,points:points}
}
//ここからは最後の形がRかCの時の下書きを作る
if(shapeList[shapeList.length -1].type ==="R" || shapeList[shapeList.length-1].type ==="C"){

return{ok:false,draft:true,error:"RやCの次の形がありません",points:points}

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

//形状追加=============================

function addShape(){

const start = readStartCoordinates()
const shapeType = shapeTypeSelect.value

const shapeId= "shape-" + nextShapeId //形状ID
const endPointId="point-" + nextPointId //終点ID
const dimentionId="dimention-" + nextDimentionId //寸法ID
let fromPointId

if(shapes.length===0){
fromPointId= "point-0"
}else{

fromPointId= shapes[shapes.length-1].endPointId

//ここからはRかCのあとなら、1つ前の形の終点から測る

if(shapes[shapes.length-1].type === "R" || shapes[shapes.length-1].type === "C"){

fromPointId = shapes[shapes.length -2].endPointId
}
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
  
  const kind1 = document.getElementById("tepaKind1").value
  const value1 = document.getElementById("tepaValue1").valueAsNumber
  const kind2 = document.getElementById("tepaKind2").value
  const value2 = document.getElementById("tepaValue2").valueAsNumber
  
  if (!Number.isFinite(value1) || !Number.isFinite(value2) || value1 <=0 || value2 <= 0) {
    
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
if (shapes.length ===0) {
  alert("前に形がないとつけられません")
  return
  
}

if (shapes[shapes.length -1].type ==="R" || shapes[shapes.length -1].type ==="C") {
  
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

// ここからはCの大きさを読んで調べる
} else if(shapeType ==="C") {
  
const size = document.getElementById('cutSize').valueAsNumber

if (!Number.isFinite(size) || size <= 0) {
  
  alert("0より大きい数字にして")
  return
}

// ここからはCを付けられる場所か調べる
if (shapes.length === 0) {
  alert("前に形がないとつけられません")
  return
  
}

if (shapes[shapes.length - 1].type === "R" || shapes[shapes.length - 1].type === "C") {
  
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
const testShapes= shapes.concat(shapeData)
const testDimentions = dimentions.concat(list)

const check = calculateProfile(start,testShapes,testDimentions)

if(check.ok === false){
alert(check.error)

//ここからは足りないだけの時は登録を続ける処理を作る
if(check.draft !== true){

return

}

}

shapes.push(shapeData)  
dimentions.push(...list) //一覧の中身を一個ずつ追加


nextShapeId++
nextPointId++
nextDimentionId += list.length

showList(check.points)  //点一覧を文字

// ここからは下書きのときは図を空にする処理をつくる
if (check.draft === true) {
  
  showSvg([])
  
} else {
  


showSvg(check.points)  //図を描く

}
showShapes()//形状一覧を見せる

//ここからは基準の点の選択肢を作り直す
showShapeFields()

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
const found = dimentions.filter(one => one.toPointId === point.id)

if(found.length === 0){

noteBox.textContent = "-"


}

for(const dimention of found){

const noteLine = document.createElement("div")

if (dimention.type === "lengthZ"){

noteLine.textContent = "長さ" + dimention.value.toFixed(3)

}else if(dimention.type === "diameterX"){

noteLine.textContent = "直径" + dimention.value.toFixed(3)

}

noteBox.append(noteLine)
}




line.append(numberBox,nameBox,xBox,zBox,noteBox)

box.append(line)

count++

}

};


//形状一覧を見せる===============================
function showShapes(){

const shapeList = document.getElementById('shapeList')
shapeList.replaceChildren()

let count =1

for(const shape of shapes){

const line = document.createElement("div")
const numberBox = document.createElement("span")
const tag = document.createElement("span")

line.classList.add("item")
numberBox.classList.add("number")
numberBox.textContent = count
tag.textContent = names[shape.type]
tag.classList.add("tag",shape.type)

line.append(numberBox,tag)
shapeList.append(line)
count++

}


};


//図を描く===============================================

function showSvg(points){


const path = document.getElementById('profilePath')

let text = ""

for(const point of points){

const x = point.Z
const y = -point.X /2

if(text ===""){

text = `M ${x} ${y}`

}else{

text += `L ${x} ${y}`

}

}


path.setAttribute("d",text)

fitSvg()

};

//図を枠に合わせる======================
function fitSvg(){

const svg = document.getElementById('profileSvg')

const path = document.getElementById('profilePath')
const box = path.getBBox()

svg.setAttribute("viewBox",`${box.x-10} ${box.y-10} ${box.width+20} ${box.height+20}`)


};

//タブの切り替え==================================
function showTab(tab,page){

makeTab.classList.remove("now")
drawTab.classList.remove("now")
listTab.classList.remove("now")

makePage.hidden = true
drawPage.hidden = true;
listPage.hidden = true;

tab.classList.add("now")
page.hidden = false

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

label.textContent = "円筒の長さ"
label.htmlFor = "cylinderLength"
input.type = "number"
input.id = "cylinderLength"

shapeFields.append(label,input)

const kindLabel = document.createElement('label')
const kindSelect = document.createElement('select')
const partOption = document.createElement("option")
const noneOption = document.createElement("option")

kindLabel.textContent = "長さの入れ方"
kindLabel.htmlFor = "lengthKind"

kindSelect.id = "lengthKind"

partOption.value = "part"
partOption.textContent = "この形の長さ"

noneOption.value = "none"
noneOption.textContent = "図面に書いてない"

kindSelect.append(partOption,noneOption)

shapeFields.append(kindLabel,kindSelect)

//ここからは基準の点の選択肢を作る
const baseLabel = document.createElement('label')
const baseSelect = document.createElement('select')

baseLabel.textContent ="基準の点"
baseLabel.htmlFor = 'basePoint'

baseSelect.id ="basePoint"

baseSelect.append(new Option("始点","point-0"))

let count =1

for(const shape of shapes){

baseSelect.append(new Option("No." + count,shape.endPointId))

count++

}

shapeFields.append(baseLabel,baseSelect)

//ここからは基準からの長さの選択肢を作る
const lengthLabel = document.createElement('label')
const lengthInput = document.createElement('input')

lengthLabel.textContent = "基準からの長さ"

lengthLabel.htmlFor ="baseLength"

lengthInput.type = "number"

lengthInput.id = "baseLength"

shapeFields.append(lengthLabel,lengthInput)

}else if(shapeType==="step"){

const label = document.createElement("label")
const input = document.createElement("input")

label.textContent = "段差の終点直径"
label.htmlFor = "stepEnd"
input.type = "number"
input.id = "stepEnd"

shapeFields.append(label,input)




}else if(shapeType==="tepa"){
//ここからはテーパの入力欄を作る
{
const kindLabel = document.createElement('label')
kindLabel.textContent = "寸法１の種類"
kindLabel.htmlFor = "tepaKind1"

const kindSelect = document.createElement('select')
kindSelect.id = "tepaKind1"

kindSelect.append(new Option("Z方向の長さ","zLength"))
kindSelect.append(new Option("終点の直径","endX"))
kindSelect.append(new Option("角度","angle"))
kindSelect.append(new Option("斜面の長さ","slantLength"))

shapeFields.append(kindLabel,kindSelect)

const valueLabel = document.createElement('label')
valueLabel.textContent = "寸法1"

valueLabel.htmlFor="tepaValue1"

const valueInput = document.createElement('input')
valueInput.type = "number"
valueInput.id = "tepaValue1"

shapeFields.append(valueLabel,valueInput)
}
//ここからは寸法2の欄を作る

{
const kindLabel = document.createElement('label')
kindLabel.textContent = "寸法2の種類"
kindLabel.htmlFor = "tepaKind2"

const kindSelect = document.createElement('select')
kindSelect.id = "tepaKind2"

kindSelect.append(new Option("Z方向の長さ","zLength"))
kindSelect.append(new Option("終点の直径","endX"))
kindSelect.append(new Option("角度","angle"))
kindSelect.append(new Option("斜面の長さ","slantLength"))

shapeFields.append(kindLabel,kindSelect)

const valueLabel = document.createElement('label')
valueLabel.textContent = "寸法2"

valueLabel.htmlFor="tepaValue2"

const valueInput = document.createElement('input')
valueInput.type = "number"
valueInput.id = "tepaValue2"

shapeFields.append(valueLabel,valueInput)
}
//ここからは直径の変わり方の欄を作る
const dimentionLabel = document.createElement('label')

dimentionLabel.textContent = "直径の変わり方"

dimentionLabel.htmlFor = "tepaDirection"

const directionSelect = document.createElement('select')
directionSelect.id = "tepaDirection"

directionSelect.append(new Option("太くなる","thick"))
directionSelect.append(new Option("細くなる","thin"))

shapeFields.append(dimentionLabel,directionSelect)
  
}else if(shapeType === "R"){//ここからはRの入力欄を作る

const label = document.createElement('label')
const input = document.createElement('input')

label.textContent = "Rの大きさ"
label.htmlFor ="roundSize"

input.type = "number"
input.id ="roundSize"

shapeFields.append(label,input)
}else if(shapeType ==="C"){
  
const label = document.createElement('label')
const input = document.createElement('input')

label.textContent = "Cの大きさ"
label.htmlFor ="cutSize"

input.type = "number"
input.id ="cutSize"

shapeFields.append(label,input)

}

};

shapeTypeSelect.addEventListener("change",showShapeFields);
addShapeButton.addEventListener('click',addShape);
makeTab.addEventListener("click",() => showTab(makeTab,makePage))
drawTab.addEventListener("click",() => showTab(drawTab,drawPage))
listTab.addEventListener("click",() => showTab(listTab,listPage))

//初期選択の円筒部に対応する入力欄表示
showShapeFields();
showTab(makeTab,makePage)
