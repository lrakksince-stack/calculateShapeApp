



//テーパ計算

document.getElementById('calculateTepaButton').addEventListener('click',() =>{tepa()});


//==========================
function tepa() {
 
 const startX = Number(document.getElementById('startX').value);
 
 const startZ = Number(document.getElementById('startZ').value);
 
 const angle = Number(document.getElementById('angle').value);
 
 const Zlength =  Number(document.getElementById('Zlength').value);
 
 const selectedRadio = document.querySelector('input[name = "which"]:checked');
 
 let xDirection;
 
 const  deltaZ = Zlength * -1;
 
 if(selectedRadio.value === "large"){
  
  xDirection = 1;
  
 } else {
 
  xDirection = -1;
  
 };
 
 const resultTepa = calculateTepa(startX,startZ,angle,deltaZ,xDirection);
 
 document.getElementById('resultTepa').textContent = `( X , Z ) = ( ${resultTepa.X.toFixed(3)} , ${resultTepa.Z.toFixed(3)} )`;
 
}

//=============================
function calculateTepa(startX,startZ,angle,deltaZ,xDirection){
 
 const endX = startX + 2*Math.abs(
  deltaZ) * Math.tan(angle * Math.PI/180) * xDirection;
 
 const endZ = startZ + deltaZ;
 
 return {X:endX,Z:endZ};
 
};

//C面計算

document.getElementById('calculateCButton').addEventListener('click',() =>{Cface()});

//==============================
function Cface() {
 
 const crossX = Number(document.getElementById('crossX').value);

const crossZ = Number(document.getElementById('crossZ').value);

const Cface = Number(document.getElementById('Cface').value);

const selectedCXRadio = Number(document.querySelector('input[name = "whichCX"]:checked').value);

const selectedCZRadio = Number(document.querySelector('input[name = "whichCZ"]:checked').value);

 const resultC = calculateC(crossX,crossZ,Cface,selectedCXRadio,selectedCZRadio);

 document.getElementById('resultC').textContent = `
 始点(X, Z) = ( ${formulaCoordinate(resultC.CstartX)} , ${formulaCoordinate(resultC.CstartZ)} )
終点(X, Z) = ( ${formulaCoordinate(resultC.CendX)} , ${formulaCoordinate(resultC.CendZ)} )`;

};

  

//=======================================
function calculateC(crossX,crossZ,Cface,XDirection,ZDirection) {
 
 const CstartX = crossX;

const CstartZ = crossZ + Cface * ZDirection;

const CendX = crossX + Cface * 2 * XDirection;

const CendZ = crossZ;

 return {CstartX:CstartX,CstartZ:CstartZ,CendX:CendX,CendZ:CendZ};
}


//R計算

document.getElementById('calculateRButton').addEventListener('click',() =>{Rmake()});

//========================
function Rmake() {

const RcrossX = Number(document.getElementById('RcrossX').value);

const RcrossZ = Number(document.getElementById('RcrossZ').value);

const Rsize = Number(document.getElementById('Rsize').value);

const selectedRXRadio = Number(document.querySelector('input[name = "whichRX"]:checked').value);

const selectedRZRadio = Number(document.querySelector('input[name = "whichRZ"]:checked').value);

const resultR= calculateR(
 RcrossX,RcrossZ,Rsize,selectedRXRadio,selectedRZRadio);

document.getElementById('resultR').textContent = `
始点( X , Z ) = ( ${formulaCoordinate(resultR.RstartX)} , ${formulaCoordinate(resultR.RstartZ)} )
終点( X , Z ) = ( ${formulaCoordinate(resultR.RendX)} , ${formulaCoordinate(resultR.RendZ)} )
`;
};

//==================================
function calculateR(RcrossX,RcrossZ,Rsize,XDirection,ZDirection) {

const RstartX = RcrossX;

const RstartZ = RcrossZ + Rsize * ZDirection;

const RendX = RcrossX + Rsize * 2 * XDirection;

const RendZ = RcrossZ;

return {RstartX:RstartX,RstartZ:RstartZ,RendX:RendX,RendZ:RendZ};
}


//形状
const shapes = [];

const segmentPathData = [];
const segmentPointData = [];


//============================
function addLineShape(){
   
    const lineAxis = document.getElementById('lineAxis').value;

if(document.getElementById('lineMove').value === ""){

alert("数値を入力してください")
return;


}

    const lineMove = Number(document.getElementById('lineMove').value);

    const shape = {
        type:"line",
        input:{
            axis:lineAxis,
            move:lineMove
        },
        cornerAfter:null
    };
    
    if (lineAxis === "cylinder") {
    shape.type = "cylinder"
    shape.input={
        length: lineMove,
        direction: -1}
}



    shapes.push(shape);

    renderShapes();
};

//=======================================
function addTepaShape(){
    const tepaAngle = Number(document.getElementById('shapeTepaAngle').value);
    const tepaDeltaZ = Number(document.getElementById('shapeTepaDeltaZ').value);
    const tepaXdirection = Number(document.getElementById('shapeTepaXdirection').value);

    const shape = {
        type:"tepa",
        input:{

            angle:tepaAngle,
            deltaZ:tepaDeltaZ,
            XDirection:tepaXdirection

        },
        cornerAfter:null
    };


    shapes.push(shape);

    renderShapes();

};

//===============================================
function calculateLine(LstartX,LstartZ,axis,move){

    let LendX = LstartX;
    let LendZ = LstartZ;
    
    if(axis === "X"){

         LendX = LstartX + move * 2;

    }else if (axis==="shoulder") {
        LendX = move;
    

    }else{

         LendZ = LstartZ + move;

    }
    return {LendX:LendX,LendZ:LendZ};

};

function formulaCoordinate(value) {
    const formula = value.toFixed(3);
    
    return Number(formula);
}

//=====================
function renderShapes(){

    const LstartX = Number(document.getElementById('shapeStartX').value);

    const LstartZ = Number(document.getElementById('shapeStartZ').value);

    const lines = [];

    const points = [];
    
    const cornerResults = [];

    let currentX =LstartX;
    let currentZ =LstartZ;

    points.push({X:LstartX,Z:LstartZ});


    for( const shape of shapes){

        if(shape.type ==="line"){
            const resultL = calculateLine(
                currentX,currentZ,shape.input.axis,shape.input.move
            )

             currentX = resultL.LendX;
             currentZ = resultL.LendZ;


            points.push({X:currentX,Z:currentZ});
            lines.push(`直線終点\|X${formulaCoordinate(currentX)} Z${formulaCoordinate(currentZ)}`);

        }

if (shape.type ==="cylinder") {
    const resultCylinder = calculateLine(currentX,currentZ,"Z",shape.input.length*shape.input.direction)
    
    currentX = resultCylinder.LendX
    currentZ = resultCylinder.LendZ
    
    points.push({X:currentX,Z:currentZ});
    
    lines.push(`円筒部終点\|X${formulaCoordinate(currentX)} Z${formulaCoordinate(currentZ)}`);

    
}

        if(shape.type === "tepa"){
            const resultT = calculateTepa(
                currentX,currentZ,shape.input.angle,shape.input.deltaZ,shape.input.XDirection
            );

            currentX = resultT.X;
            currentZ = resultT.Z;


            points.push({X:currentX,Z:currentZ});
            lines.push(`テーパ終点\|X${formulaCoordinate(currentX)} Z${formulaCoordinate(currentZ)}`);


        }
        
    }

	const selectRpoint = document.getElementById('selectRpoint');
	selectRpoint.options.length = 1;

const selectCpoint = document.getElementById('selectCpoint');
	selectCpoint.options.length = 1;


    for(let i = 1;i<points.length -1;i++){
	
	const selectRpoints = document.createElement('option');
	const selectCpoints = document.createElement('option');


	selectRpoints.value = i;
	selectRpoints.textContent = `${i}つ目の角`;
	selectRpoint.appendChild(selectRpoints);

	selectCpoints.value = i;
	selectCpoints.textContent = `${i}つ目の角`;
	selectCpoint.appendChild(selectCpoints);
	
	const RorNot = shapes[i -1].cornerAfter;
	
	if (RorNot === null) {
   	 continue;	    
	}
	

        const beforePoint = points[i-1];
        const cornerPoint = points[i];
        const afterPoint = points[i+1];

        const Xchange =  (beforePoint.X - cornerPoint.X)/2;
        const Zchange = beforePoint.Z - cornerPoint.Z;

        const XnextChange = (afterPoint.X - cornerPoint.X)/2;
        const ZnextChange = afterPoint.Z - cornerPoint.Z;
        

        const lengthBeforePoint = Math.hypot(Xchange,Zchange);
        const lengthAfterPoint = Math.hypot(XnextChange,ZnextChange);
        
        if(lengthBeforePoint ===0 || lengthAfterPoint ===0){
            
            alert("長さ0");
            shapes[i-1].cornerAfter=null;
            
            continue;
        }
        
        const crossValue = Xchange * ZnextChange - Zchange * XnextChange;
        
        if (Math.abs(crossValue) <= 10**-10 *lengthBeforePoint * lengthAfterPoint){
            
            alert("むり");
            shapes[i-1].cornerAfter=null;
            
            continue;
        }

        const changeBeforePointX = Xchange / lengthBeforePoint;
        const changeBeforePointZ = Zchange / lengthBeforePoint;

        const changeAfterPointX = XnextChange / lengthAfterPoint;
        const changeAfterPointZ = ZnextChange / lengthAfterPoint;

	if(RorNot.type === "R"){

        let cosChange = changeBeforePointX * changeAfterPointX + changeBeforePointZ * changeAfterPointZ; 

        if(cosChange < -1){
            cosChange = -1;
        }else if(cosChange > 1){
            cosChange = 1;
        };

        const angleCos = Math.acos(cosChange);
        
        const cornerAway = RorNot.size/Math.tan(angleCos/2);
        
        if (RorNot.size <= 0 || lengthBeforePoint < cornerAway || lengthAfterPoint < cornerAway) {
    
    alert("R寸法は0より大きく、前後の線分に収まる値にしてください")
    shapes[i - 1].cornerAfter = null;
    continue;
}
        
        
        
        const RstartPointX = cornerPoint.X + changeBeforePointX * cornerAway *2;
        
        const RstartPointZ = cornerPoint.Z + changeBeforePointZ * cornerAway;
        
        const RendPointX = cornerPoint.X + changeAfterPointX * cornerAway *2;
        
        const RendPointZ = cornerPoint.Z + changeAfterPointZ * cornerAway;
        
        const Rcenter = Math.hypot(
            changeBeforePointX+changeAfterPointX,changeBeforePointZ+changeAfterPointZ
        );
        
        const RcenterX = (changeBeforePointX+changeAfterPointX)/Rcenter;
        
        const RcenterZ = (changeBeforePointZ+changeAfterPointZ)/Rcenter;
        
        const Rdistance = RorNot.size/Math.sin(angleCos/2);
        
        const RcenterPointX = cornerPoint.X + RcenterX *2 * Rdistance;
        
        const RcenterPointZ = cornerPoint.Z + RcenterZ * Rdistance;
        
        cornerResults[i] = {
            開始点:[RstartPointX,RstartPointZ],
            終了点:[RendPointX,RendPointZ],
            中心:[RcenterPointX,RcenterPointZ],
            半径:RorNot.size,
	    type:"R"
            
        }
        
        lines[i-1] = `直線終点\|X${formulaCoordinate(RstartPointX)},Z${formulaCoordinate(RstartPointZ)}\nR開始\|X${formulaCoordinate(RstartPointX)},Z${formulaCoordinate(RstartPointZ)}\nR終点\|X${formulaCoordinate(RendPointX)},Z${formulaCoordinate(RendPointZ)}`;

    
        

	}else if(RorNot.type === "C"){
	    
	    if (RorNot.size <= 0 || lengthBeforePoint < RorNot.size || lengthAfterPoint < RorNot.size ){
	        
	        alert("C寸法は0より大きく、線分の長さ以下にしてください")
	        shapes[i-1].cornerAfter = null;
	        continue;
	    }
	
	const CstartPointX = cornerPoint.X + changeBeforePointX * RorNot.size *2;
	const CstartPointZ = cornerPoint.Z + changeBeforePointZ * RorNot.size;

	const CendPointX = cornerPoint.X + changeAfterPointX * RorNot.size *2;
	const CendPointZ = cornerPoint.Z + changeAfterPointZ * RorNot.size ;

	cornerResults[i] = {
            開始点:[CstartPointX,CstartPointZ],
            終了点:[CendPointX,CendPointZ],
            type:"C"
            
        }



	 lines[i-1] = `直線終点\|X${formulaCoordinate(CstartPointX)},Z${formulaCoordinate(CstartPointZ)}\nC面開始点\|X${formulaCoordinate(CstartPointX)},Z${formulaCoordinate(CstartPointZ)}\nC面終了点\|X${formulaCoordinate(CendPointX)},Z${formulaCoordinate(CendPointZ)}`;
	};



    };

    const output = lines.join('\n');
    const coordinatedLines = output.split('\n');
    const shapeList = document.getElementById('shapeList');
    shapeList.textContent = '';

    const highlightPoint = document.getElementById('highlightPoint');
    
    const highlightPath = document.getElementById("highlightPath");


    coordinatedLines.forEach((coordinate,index) => {
	
	const splitCoordinate = coordinate.split("|");
	const stepNumber = document.createElement("span");
	stepNumber.textContent = index+1
	stepNumber.className = "step-number"

	const stepName = document.createElement("span");
	stepName.textContent = splitCoordinate[0]
	stepName.className = "step-name"

	const stepCoords = document.createElement("span");
	stepCoords.textContent = splitCoordinate[1]
	stepCoords.className = "step-coords"
	
	const positionButton = document.createElement('button');

	positionButton.appendChild(stepNumber);
	positionButton.appendChild(stepName);
	positionButton.appendChild(stepCoords);


	positionButton.addEventListener('click',() =>{

	const point = segmentPointData[index];
	highlightPoint.setAttribute("cx",point.svgX)
	highlightPoint.setAttribute("cy",point.svgY)
	highlightPoint.setAttribute("visibility","visible");
	    
	    const allButton = shapeList.querySelectorAll("button");
	allButton.forEach((aButton) => {

	aButton.classList.remove("selected");

	});

highlightPath.setAttribute("d",segmentPathData[index])

positionButton.classList.add("selected");
	
});
	shapeList.appendChild(positionButton);

})

    highlightPoint.setAttribute("visibility","hidden")

    drawShape(points,cornerResults);
    
    highlightPath.setAttribute("d","")
    
};


//=====================================
function drawShape(points,cornerResults){

const shapePath = document.getElementById('shapePath');

let smallestMinX = points[0].X;

let smallestMinZ = points[0].Z;

let maxMaxX = points[0].X;

let maxMaxZ = points[0].Z;

for(const point of points){

	if(point.X< smallestMinX){
	smallestMinX = point.X;
	};

	if(point.Z < smallestMinZ){
	smallestMinZ = point.Z;
	};

	if(point.X > maxMaxX){
	maxMaxX = point.X;
	};

	if(point.Z > maxMaxZ){
	maxMaxZ = point.Z;
	};

	};
	
    const svgWidth = 300;
    const svgHeight = 200;
    const margin = 20;
    const drawWidth = svgWidth - margin *2;
    const drawHeight = svgHeight - margin *2;
    let zRange = maxMaxZ - smallestMinZ;
    let xRadiusRange = (maxMaxX - smallestMinX)/2;
    
    if (xRadiusRange === 0){
        xRadiusRange =1 ;
    };
    if(zRange ===0){
        zRange =1;
    }
    
	const scale = Math.min(drawWidth/zRange,drawHeight/xRadiusRange);
	
	const Zmiddle = (smallestMinZ+maxMaxZ)/2;
	const Xmiddle = (smallestMinX+maxMaxX)/2;

//==================
function toSVG(X,Z){

const toSvgX = svgWidth/2 +(Z - Zmiddle)* scale;
const toSvgY = svgHeight/2 - ((X-Xmiddle)/2)* scale;

return {svgX:toSvgX,svgY:toSvgY};
	
};

const firstSVG = toSVG(points[0].X,points[0].Z);

let previousPoint = firstSVG;


segmentPathData.length = 0;
segmentPointData.length=0;
let previousSVG = firstSVG;

let pathData = `M ${firstSVG.svgX} ${firstSVG.svgY}`;

for(let i = 1;i<points.length;i++){

const cornerResult = cornerResults[i];

if(cornerResult){

if(cornerResult.type ==="R"){
const rStartSVG = toSVG(cornerResult.開始点[0],cornerResult.開始点[1]);

const rEndSVG = toSVG(cornerResult.終了点[0],cornerResult.終了点[1]);

pathData += `L ${rStartSVG.svgX} ${rStartSVG.svgY}`;

segmentPathData.push(`M ${previousSVG.svgX} ${previousSVG.svgY} L ${rStartSVG.svgX} ${rStartSVG.svgY}`)

segmentPointData.push(rStartSVG);
segmentPointData.push(rStartSVG);
segmentPointData.push(rEndSVG);

const rCenterSVG = toSVG(cornerResult.中心[0],cornerResult.中心[1]);
const rSvgRadius = cornerResult.半径 * scale;

const turnValue = (rStartSVG.svgX - rCenterSVG.svgX)*(rEndSVG.svgY - rCenterSVG.svgY)
- (rStartSVG.svgY - rCenterSVG.svgY)*(rEndSVG.svgX - rCenterSVG.svgX)

const sweepFlag = turnValue >0 ? 1:0;
pathData += `A ${rSvgRadius} ${rSvgRadius} 0 0 ${sweepFlag} ${rEndSVG.svgX} ${rEndSVG.svgY}`

segmentPathData.push(`M ${rStartSVG.svgX} ${rStartSVG.svgY} A ${rSvgRadius} ${rSvgRadius} 0 0 ${sweepFlag} ${rEndSVG.svgX} ${rEndSVG.svgY}`)

segmentPathData.push(segmentPathData[segmentPathData.length
    -1]);

previousSVG = rEndSVG;

}else if(cornerResult.type === "C"){

const CStartSVG = toSVG(cornerResult.開始点[0],cornerResult.開始点[1]);
const CEndSVG = toSVG(cornerResult.終了点[0],cornerResult.終了点[1]);

pathData += `L ${CStartSVG.svgX} ${CStartSVG.svgY}`;
pathData += `L ${CEndSVG.svgX} ${CEndSVG.svgY}`;

segmentPathData.push(`M ${previousSVG.svgX} ${previousSVG.svgY} L ${CStartSVG.svgX} ${CStartSVG.svgY}`)

segmentPathData.push(`M ${CStartSVG.svgX}  ${CStartSVG.svgY} L ${CEndSVG.svgX}  ${CEndSVG.svgY}`)

segmentPointData.push(CStartSVG);
segmentPointData.push(CStartSVG);
segmentPointData.push(CEndSVG);


segmentPathData.push(segmentPathData[segmentPathData.length - 1]);
    
    previousSVG = CEndSVG;

}


}else{

const currentSVG = toSVG(points[i].X,points[i].Z);



segmentPathData.push(`M ${previousSVG.svgX} ${previousSVG.svgY} L ${currentSVG.svgX} ${currentSVG.svgY}`);

previousSVG = currentSVG;
pathData += `L ${currentSVG.svgX} ${currentSVG.svgY}`;

segmentPointData.push(currentSVG);


}

};

	
shapePath.setAttribute("d",pathData);
	
};





//======================
function addCornerR(){

const selectRpointN = Number(document.getElementById('selectRpoint').value);
const cornerRsize = Number(document.getElementById('cornerRsize').value);

if(!Number.isInteger(selectRpointN) || selectRpointN >= shapes.length || selectRpointN < 1){

alert("角を選択してください")
return
}

shapes[selectRpointN -1].cornerAfter = {
type:"R",
size:cornerRsize
};

renderShapes();
};

//=========================
function addCornerC(){

const selectCpointN = Number(document.getElementById('selectCpoint').value);
const cornerCsize = Number(document.getElementById('cornerCsize').value);

if(!Number.isInteger(selectCpointN) || selectCpointN >= shapes.length || selectCpointN < 1){

alert("角を選択してください")
return
}


shapes[selectCpointN -1].cornerAfter = {
type:"C",
size:cornerCsize
};

renderShapes();



};


//タブ切替
const tabOutline = document.getElementById('tabOutline');

const tabSingle = document.getElementById('tabSingle');

const outlinePanel = document.getElementById('outlinePanel');

const singlePanel = document.getElementById('singlePanel');

tabOutline.addEventListener('click',() =>{
     outlinePanel.hidden = false;
     singlePanel.hidden = true;
     tabOutline.classList.add("active");
     tabSingle.classList.remove("active")
    
})

tabSingle.addEventListener('click',() =>{
    
    outlinePanel.hidden = true;
    singlePanel.hidden = false;
    tabSingle.classList.add("active");
    tabOutline.classList.remove("active")
    
})

const shapeButtons = document.querySelectorAll(".shape-modes button")

const shapeForms = document.querySelectorAll(".shape-form")

shapeButtons.forEach((shapeButton)=>{
    
    shapeButton.addEventListener('click',() =>{
        
        const previousButton = document.querySelector(".shape-modes button.active")
        
        if (previousButton) {
            previousButton.classList.remove("active")
            
            document.getElementById(previousButton.dataset.target).hidden = true;
            
            shapeButton.classList.add("active")
            
            document.getElementById(shapeButton.dataset.target
            ).hidden = false;
        }
        
        
        
    })
    
}

)


