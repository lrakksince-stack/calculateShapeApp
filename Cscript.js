//部品取得 

const startXinput = document.getElementById('startX')
const startZinput = document.getElementById('startZ')

const shapeTypeSelect=document.getElementById('shapeType')
const shapeFields = document.getElementById('shapeFields')

const addShapeButton = document.getElementById('addShapeButton')

const shapes=[]
const dimentions=[]

let nextShapeId=1
let nextPointId=1
let nextDimentionId=1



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


//次の座標計算=========================================
function calculateCoordinates(start,shapeType,size,way) {
  
  if (shapeType==="lineX"|| shapeType ==="step") {
    return {X:size,Z:start.Z}
  }else if(shapeType ==="lineZ" ||shapeType==="cylinder"){
    
    

return{X:start.X,Z:start.Z + size*Number(way)}

}

};


//登録済み形状を始点から計算==========================

function calculateProfile(start,shapeList,dimentionList){

const points=[{id:start.id,X:start.X,Z:start.Z}]

for(const shape of shapeList){

const previousPoint = points[points.length-1]

if(shape.type !== "lineX" && shape.type !== "lineZ" && shape.type !== "cylinder" &&  shape.type !=="step"){

return{ok:false,error:"未対応の形状"} 


}

//条件にあうかチェック
const matches = dimentionList.filter(dimention =>(
(shape.type === "lineX"|| shape.type==="step" ) &&
dimention.type ==="diameterX" &&  //Xの直径を表す数字か
dimention.fromPointId === previousPoint.id &&  //今の線の始点を参照しているか
dimention.toPointId === shape.endPointId  //今の線の終点を参照しているか

)||(

(shape.type === "lineZ" || shape.type ==="cylinder") && 
dimention.type ==="lengthZ" &&  //Xの直径を表す数字か
dimention.fromPointId === previousPoint.id &&  //今の線の始点を参照しているか
dimention.toPointId === shape.endPointId  //今の線の終点を参照しているか

))


//数字が決まらないなら終了
if(matches.length !==1){

return{ok:false,error:"図面の数字が一つに決まらない"} 

}
const size = matches[0].value

if(!Number.isFinite(size) || size <0){

return{ok:false,error:"直径が不正"} 

}

const nextPoint = calculateCoordinates(previousPoint,shape.type,size,matches[0].way)

points.push({id:shape.endPointId,X:nextPoint.X,Z:nextPoint.Z})

}

return{ok:true,points:points}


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

}

const list = []

if(start === undefined){
return
}

const shapeData={id:shapeId,type:shapeType,endPointId:endPointId}

if(shapeType==="lineX"){
  const endXinput = document.getElementById('lineXEnd')
  

  
  const endXvalue = endXinput.value
  
  if (endXvalue ==="") {
    alert("終点を入力してください")
    return
  }
  
const endX = Number(endXvalue)
  
  if (endX < 0) {
    alert("終点が負")
    return
  }



const dimentionData={id:dimentionId,type:"diameterX",value:endX,fromPointId:fromPointId,toPointId:endPointId}

list.push(dimentionData)        //今のIDの情報を形状配列と寸法配列に入れる


}else if(shapeType==="lineZ"){

const move = document.getElementById('lineZMove').valueAsNumber

const way = document.getElementById('lineZWay').value

if( !Number.isFinite(move) || move <=0){

alert("Zは0より大きくして")
return

}

if(way !=="-1" && way !== "1" ){

alert("方向は？")
return

}

const dimentionData={id:dimentionId,type:"lengthZ",value:move,fromPointId:fromPointId,toPointId:endPointId,way:way}

list.push(dimentionData)        //今のIDの情報を形状配列と寸法配列に入れる

}else if (shapeType === "cylinder") {
  
  const move = document.getElementById('cylinderLength').valueAsNumber
  
  if (!Number.isFinite(move) || move <=0 ) {
    
    alert("0より大きい数字にして")
    return
    
  }
  
  const dimentionData = { id: dimentionId, type: "lengthZ", value: move, fromPointId: fromPointId, toPointId: endPointId,way:-1}

list.push(dimentionData) //今のIDの情報を形状配列と寸法配列に入れる
  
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

}else{

alert("未対応")
return

}

const testShapes= shapes.concat(shapeData)
const testDimentions = dimentions.concat(list)

const check = calculateProfile(start,testShapes,testDimentions)

if(check.ok === false){
alert(check.error)
return
}

shapes.push(shapeData)  
dimentions.push(...list) //一覧の中身を一個ずつ追加


nextShapeId++
nextPointId++
nextDimentionId += list.length

showList(check.points)  //点一覧を文字

showSvg(check.points)  //図を描く


};

//点の一覧を文字にする================================

function showList(points){

const box = document.getElementById("coordinateList")
box.replaceChildren()


for(const point of points){

const line = document.createElement("p")

line.textContent =`${point.id} X${point.X.toFixed(3)} Z${point.Z.toFixed(3)}`

box.append(line)

}

};


//図を描く===============================================

function showSvg(points){

const svg = document.getElementById('profileSvg')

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

const box = path.getBBox()

svg.setAttribute("viewBox",`${box.x-10} ${box.y-10} ${box.width+20} ${box.height+20}`)


};

//形状に応じた入力欄表示================================

function showShapeFields(){

const shapeType = shapeTypeSelect.value

//古い入力欄を残さない
shapeFields.replaceChildren()

if(shapeType ==="lineX"){

const label = document.createElement("label")
const input = document.createElement("input")

label.textContent="終点直径"
label.htmlFor="lineXEnd"  //labelのfor指定
input.type="number"
input.id="lineXEnd"


shapeFields.append(label)
shapeFields.append(input)

}else if(shapeType==="lineZ"){

const label = document.createElement("label")
const input = document.createElement("input")
const wayLabel = document.createElement("label")
const way = document.createElement("select")
const minus = document.createElement("option")
const plus = document.createElement("option")

label.textContent="Zの長さ"
label.htmlFor="lineZMove"  //labelのfor指定 lineZMoveのIdの部品の為のラベル　

input.type="number"
input.id="lineZMove"
input.min="0"
input.step="any"

wayLabel.textContent="Zの方向"
wayLabel.htmlFor ="lineZWay"

way.id="lineZWay"

minus.textContent = "Zマイナス方向"
minus.value ="-1"

plus.textContent = "Zプラス方向"
plus.value ="1"


shapeFields.append(label,input,wayLabel,way)


way.append(minus,plus)


}else if(shapeType==="cylinder"){

const label = document.createElement("label")
const input = document.createElement("input")

label.textContent = "円筒の長さ"
label.htmlFor = "cylinderLength"
input.type = "number"
input.id = "cylinderLength"

shapeFields.append(label,input)

}else if(shapeType==="step"){

const label = document.createElement("label")
const input = document.createElement("input")

label.textContent = "段差の終点直径"
label.htmlFor = "stepEnd"
input.type = "number"
input.id = "stepEnd"

shapeFields.append(label,input)




}else if(shapeType==="tepa"){



}


};

shapeTypeSelect.addEventListener("change",showShapeFields);
addShapeButton.addEventListener('click',addShape);

//初期選択の直線Xに対応する入力欄表示
showShapeFields();
