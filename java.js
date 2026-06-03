const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const menu = document.getElementById("menu");
const gameOver = document.getElementById("gameOver");
const btnJogar = document.getElementById("btnJogar");
const btnReviver = document.getElementById("btnReviver");
const btnReiniciar = document.getElementById("btnReiniciar");
const pontuacaoTexto = document.getElementById("pontuacao");
const moedasTexto = document.getElementById("moedas");
const recordeTexto = document.getElementById("recorde");

let jogoAtivo = false;
let pontos = 0;
let moedas = 0;
let velocidade = 4;
let recorde = Number(localStorage.getItem("recorde")) || 0;
recordeTexto.textContent = recorde;

let tempoJogo = 0;
const duracaoCiclo = 20000;
let reviving = false;
let revivingTimer = 0;
let totalPilastras = 0;
let animAsas = 0;

const jogador = { x: 150, y: 200, largura: 50, altura: 50, velocidadeY: 0, gravidade: 0.35, forcaPulo: -7.5 };
let obstaculos = [];
let pilastraQueMatou = null;
let chaoX = 0;
let nuvens = [{ x: 100, y: 80 }, { x: 400, y: 120 }, { x: 750, y: 70 }];
let estrelas = [];

for(let i=0;i<50;i++){
    estrelas.push({x:Math.random()*1000, y:Math.random()*400, tamanho:Math.random()*2+1, brilho:Math.random()});
}

function iniciarJogo(){
    menu.style.display="none";
    canvas.style.display="block";
    document.getElementById("hud").style.display="flex";
    gameOver.style.display="none";
    pontos=0;moedas=0;velocidade=4;tempoJogo=0;reviving=false;revivingTimer=0;totalPilastras=0;
    pontuacaoTexto.textContent=pontos;
    moedasTexto.textContent=moedas;
    jogador.y=200;
    jogador.velocidadeY=0;
    obstaculos=[];
    criarObstaculo();
    criarObstaculo();
    jogoAtivo=true;
    requestAnimationFrame(loop);
}

function criarObstaculo(){
    const topo=Math.random()*180+60;
    const espaco=190;
    let startX=canvas.width;
    if(obstaculos.length>0){startX=Math.max(canvas.width,obstaculos[obstaculos.length-1].x+450);}
    totalPilastras++;
    let temMoeda=(totalPilastras>=2&&totalPilastras%3===2);
    

    let musgosCima = [];
    let musgosBaixo = [];
    for(var i=5;i<topo;i+=30){if(Math.random()>0.3){musgosCima.push(20+Math.random()*40);}}
    for(var i=topo+30;i<canvas.height;i+=30){if(Math.random()>0.3){musgosBaixo.push(20+Math.random()*40);}}
    
    obstaculos.push({
        x:startX, largura:80, topo:topo, base:topo+espaco, 
        passou:false, moeda:temMoeda, coletada:false,
        musgosCima:musgosCima, musgosBaixo:musgosBaixo
    });
}

function interpolaCor(cor1,cor2,fator){
    const r1=parseInt(cor1.slice(1,3),16),g1=parseInt(cor1.slice(3,5),16),b1=parseInt(cor1.slice(5,7),16);
    const r2=parseInt(cor2.slice(1,3),16),g2=parseInt(cor2.slice(3,5),16),b2=parseInt(cor2.slice(5,7),16);
    const r=Math.round(r1+(r2-r1)*fator),g=Math.round(g1+(g2-g1)*fator),b=Math.round(b1+(b2-b1)*fator);
    return "rgb("+r+","+g+","+b+")";
}

function desenharFundo(){
    tempoJogo+=16;
    animAsas+=0.3;
    const fase=(tempoJogo%duracaoCiclo)/duracaoCiclo;
    const intensidade=(Math.sin(fase*Math.PI*2-Math.PI/2)+1)/2;
    const corCeuDia="#4A90D9",corCeuNoite="#0D1B2A",corChaoDia="#8B7355",corChaoNoite="#3D2B1F";
    ctx.fillStyle=interpolaCor(corCeuNoite,corCeuDia,intensidade);
    ctx.fillRect(0,0,canvas.width,canvas.height);
    if(intensidade<0.5){
        ctx.fillStyle="#F4E99B";ctx.beginPath();ctx.arc(850,80,40,0,Math.PI*2);ctx.fill();
        estrelas.forEach(function(e){
            let brilho=(Math.sin(tempoJogo*0.005+e.brilho*10)+1)/2;
            ctx.fillStyle="rgba(255,255,255,"+(brilho*intensidade*2)+")";
            ctx.beginPath();ctx.arc(e.x,e.y,e.tamanho,0,Math.PI*2);ctx.fill();
        });
    }
    ctx.fillStyle=intensidade>0.5?"#FFF":"#4A5568";
    nuvens.forEach(function(nuvem){
        ctx.beginPath();ctx.arc(nuvem.x,nuvem.y,30,0,Math.PI*2);ctx.arc(nuvem.x+25,nuvem.y-15,35,0,Math.PI*2);ctx.arc(nuvem.x+55,nuvem.y,30,0,Math.PI*2);
        ctx.fill();nuvem.x-=0.5;if(nuvem.x<-60){nuvem.x=canvas.width+60;}
    });
    ctx.fillStyle=interpolaCor(corChaoNoite,corChaoDia,intensidade);
    for(let i=0;i<canvas.width+40;i+=40){ctx.fillRect(i-chaoX,canvas.height-30,30,4);}
    chaoX+=velocidade;if(chaoX>=40){chaoX=0;}
}

function desenharJogador(){
    var x=jogador.x,y=jogador.y,l=jogador.largura,a=jogador.altura;
    var asaY=Math.sin(animAsas)*10;
    ctx.fillStyle="rgba(0,0,0,0.2)";ctx.beginPath();ctx.ellipse(x+l/2,y+a+5,l/2+5,8,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#FF6B35";ctx.beginPath();ctx.ellipse(x+l/2,y+a/2,l/2,a/2-5,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#FF8C5A";ctx.beginPath();ctx.ellipse(x+l/2-5,y+a/2-5,l/2-10,a/2-12,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#E55A2B";ctx.beginPath();ctx.moveTo(x+10,y+a/2);ctx.quadraticCurveTo(x-15,y+a/2+asaY-10,x+5,y+a-10);ctx.lineTo(x+15,y+a/2+5);ctx.fill();
    ctx.beginPath();ctx.moveTo(x+l-10,y+a/2);ctx.quadraticCurveTo(x+l+15,y+a/2+asaY-10,x+l-5,y+a-10);ctx.lineTo(x+l-15,y+a/2+5);ctx.fill();
    ctx.fillStyle="#FFD93D";ctx.beginPath();ctx.moveTo(x+l-5,y+a/2-5);ctx.lineTo(x+l+12,y+a/2);ctx.lineTo(x+l-5,y+a/2+5);ctx.fill();
    ctx.fillStyle="#FFF";ctx.beginPath();ctx.arc(x+l-15,y+a/2-8,10,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#222";ctx.beginPath();ctx.arc(x+l-13,y+a/2-8,5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#FFF";ctx.beginPath();ctx.arc(x+l-15,y+a/2-10,2,0,Math.PI*2);ctx.fill();
    ctx.fillStyle="#E55A2B";ctx.beginPath();ctx.moveTo(x,y+a/2);ctx.lineTo(x-15,y+a/2-10);ctx.lineTo(x-10,y+a/2);ctx.lineTo(x-15,y+a/2+10);ctx.fill();
}

function atualizarJogador(){
    jogador.velocidadeY+=jogador.gravidade;
    jogador.y+=jogador.velocidadeY;
}

function atualizarObstaculos(){
    if(obstaculos.length===0||obstaculos[obstaculos.length-1].x<canvas.width-400){criarObstaculo();}
    obstaculos.forEach(function(obs){
        obs.x-=velocidade;
        if(!obs.passou&&obs.x+obs.largura<jogador.x){obs.passou=true;pontos++;pontuacaoTexto.textContent=pontos;if(velocidade<12){velocidade+=0.15;}}
        if(obs.moeda&&!obs.coletada){
            let meioY=(obs.topo+obs.base)/2;
            if(jogador.x<obs.x+60&&jogador.x+jogador.largura>obs.x+20&&Math.abs(jogador.y+jogador.altura/2-meioY)<30){
                moedas++;obs.coletada=true;obs.moeda=false;moedasTexto.textContent=moedas;
            }
        }
    });
    obstaculos=obstaculos.filter(function(obs){return obs.x>-100;});
}

function desenharObstaculos(){
    obstaculos.forEach(function(obs){
        
        ctx.fillStyle="rgba(0,0,0,0.3)";
        ctx.fillRect(obs.x+5,0,obs.largura,obs.topo);
        ctx.fillRect(obs.x+5,obs.base,obs.largura,canvas.height-obs.base);
        
        ctx.fillStyle="#5D4E37";
        ctx.fillRect(obs.x,0,obs.largura,obs.topo);
        ctx.fillStyle="#4A3F2D";
        for(var i=0;i<obs.topo;i+=25){
            ctx.fillRect(obs.x+2,i,obs.largura-4,3);
            ctx.fillRect(obs.x+2,i+22,obs.largura-4,3);
        }
        ctx.fillStyle="#6B5A43";
        ctx.fillRect(obs.x,0,5,obs.topo);
        
        ctx.fillStyle="#4A6741";
        if(obs.musgosCima){
            obs.musgosCima.forEach(function(mx){
                ctx.beginPath();ctx.arc(obs.x+mx,i,5,0,Math.PI*2);ctx.fill();
            });
        }
        
        ctx.fillStyle="#5D4E37";
        ctx.fillRect(obs.x,obs.base,obs.largura,canvas.height-obs.base);
        ctx.fillStyle="#4A3F2D";
        for(var i=obs.base;i<canvas.height;i+=25){
            ctx.fillRect(obs.x+2,i,obs.largura-4,3);
            ctx.fillRect(obs.x+2,i+22,obs.largura-4,3);
        }
        ctx.fillStyle="#6B5A43";
        ctx.fillRect(obs.x,obs.base,5,canvas.height-obs.base);
        
        ctx.fillStyle="#4A6741";
        if(obs.musgosBaixo){
            obs.musgosBaixo.forEach(function(mx){
                ctx.beginPath();ctx.arc(obs.x+mx,i,5,0,Math.PI*2);ctx.fill();
            });
        }
        
        if(obs.moeda&&!obs.coletada){
            ctx.fillStyle="rgba(255,215,0,0.3)";
            ctx.beginPath();ctx.arc(obs.x+40,(obs.topo+obs.base)/2,18,0,Math.PI*2);ctx.fill();
            ctx.fillStyle="#FFD700";
            ctx.beginPath();ctx.arc(obs.x+40,(obs.topo+obs.base)/2,12,0,Math.PI*2);ctx.fill();
            ctx.fillStyle="#FFA500";
            ctx.beginPath();ctx.arc(obs.x+40,(obs.topo+obs.base)/2,8,0,Math.PI*2);ctx.fill();
        }
    });
}

function desenharTimerRevive(){
    if(!reviving)return;
    let segundos=Math.ceil((3000-revivingTimer)/1000);
    if(segundos<1)segundos=1;
    ctx.fillStyle="rgba(0,0,0,0.7)";
    ctx.fillRect(canvas.width/2-60,canvas.height/2-60,120,120);
    ctx.fillStyle="#FFF";
    ctx.font="bold 80px Arial";
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    ctx.fillText(segundos,canvas.width/2,canvas.height/2);
    ctx.font="20px Arial";
    ctx.fillText("REVIVENDO...",canvas.width/2,canvas.height/2+40);
}

function verificarColisao(){
    if(jogador.y<=0||jogador.y+jogador.altura>=canvas.height-25){
        pilastraQueMatou=obstaculos.find(function(o){return o.x>jogador.x})||obstaculos[obstaculos.length-1];
        morrer();
        return;
    }
    obstaculos.forEach(function(obs){
        if(jogador.x<obs.x+obs.largura&&jogador.x+jogador.largura>obs.x&&(jogador.y<obs.topo||jogador.y+jogador.altura>obs.base)){
            pilastraQueMatou=obs;
            morrer();
        }
    });
}

function morrer(){
    jogoAtivo=false;
    reviving=false;
    revivingTimer=0;
    if(pontos>recorde){
        recorde=pontos;
        localStorage.setItem("recorde",recorde);
        recordeTexto.textContent=recorde;
    }
    gameOver.style.display="block";
}

function loop(){
    if(reviving){
        revivingTimer+=16;
        ctx.clearRect(0,0,canvas.width,canvas.height);
        desenharFundo();
        desenharObstaculos();
        desenharJogador();
        desenharTimerRevive();
        if(revivingTimer>=3000){
            reviving=false;
            revivingTimer=0;
            let novaPosX=pilastraQueMatou.x-300;
            if(novaPosX<50)novaPosX=50;
            let meioBuraco=(pilastraQueMatou.topo+pilastraQueMatou.base)/2;
            let novaPosY=meioBuraco-jogador.altura/2;
            jogador.x=novaPosX;
            jogador.y=novaPosY;
            jogador.velocidadeY=0;
            jogoAtivo=true;
        }
        requestAnimationFrame(loop);
        return;
    }
    if(!jogoAtivo)return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    desenharFundo();
    atualizarJogador();
    atualizarObstaculos();
    desenharObstaculos();
    desenharJogador();
    verificarColisao();
    requestAnimationFrame(loop);
}

function pular(){
    if(jogoAtivo&&!reviving){
        jogador.velocidadeY=jogador.forcaPulo;
    }
}

document.addEventListener("keydown",function(e){if(e.code==="Space"){e.preventDefault();pular();}});
canvas.addEventListener("click",pular);
btnJogar.addEventListener("click",iniciarJogo);
btnReviver.addEventListener("click",function(){
    if(moedas>=1&&!reviving){
        moedas--;
        moedasTexto.textContent=moedas;
        gameOver.style.display="none";
        reviving=true;
        revivingTimer=0;
        loop();
    }
});
btnReiniciar.addEventListener("click",function(){location.reload();});