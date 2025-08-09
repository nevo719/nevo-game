import React, { useRef, useEffect, useState } from "react";

export default function FlupyBird() {
  const canvasRef = useRef(null);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [memeIndex, setMemeIndex] = useState(0);
  const [unlockedSkins, setUnlockedSkins] = useState([0]); // 0 is default skin
  const memes = [
    "https://i.imgur.com/4M7IWwP.png",
    "https://i.imgur.com/w1r4FQF.png",
    "https://i.imgur.com/5tj6S7Ol.png",
    "https://i.imgur.com/oYiTqum.jpg"
  ];

  const imagesRef = useRef([]);
  useEffect(() => {
    imagesRef.current = memes.map((src) => {
      const img = new Image();
      img.src = src;
      return img;
    });
  }, []);

  const birdRef = useRef({ x: 80, y: 150, vy: 0, w: 40, h: 30 });
  const pipesRef = useRef([]);
  const lastTimeRef = useRef(0);
  const animationRef = useRef(null);

  const startGame = () => {
    birdRef.current = { x: 80, y: 150, vy: 0, w: 40, h: 30 };
    pipesRef.current = [];
    setScore(0);
    setCoins(0);
    setGameOver(false);
    setRunning(true);
    setMemeIndex(unlockedSkins[0]);
    lastTimeRef.current = performance.now();
  };

  const stopGame = () => {
    setRunning(false);
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === "Space") flap();
      if (e.code === "Enter" && !running) startGame();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running]);

  const flap = () => {
    if (!running) return;
    birdRef.current.vy = -6;
  };

  useEffect(() => {
    let spawnTimer = null;
    if (running) {
      spawnTimer = setInterval(() => {
        const id = Math.random().toString(36).slice(2, 9);
        const gap = 120;
        const topH = 50 + Math.random() * 180;
        pipesRef.current.push({ id, x: 480, topH, gap, width: 60, counted: false });
      }, 1400);
    }
    return () => clearInterval(spawnTimer);
  }, [running]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    function loop(t) {
      const dt = Math.min(30, t - lastTimeRef.current);
      lastTimeRef.current = t;
      if (running && !gameOver) {
        const bird = birdRef.current;
        bird.vy += 0.25; // slower gravity
        bird.y += bird.vy;
        if (bird.y + bird.h > canvas.height) {
          bird.y = canvas.height - bird.h;
          endGame();
        }
        if (bird.y < 0) bird.y = 0;

        pipesRef.current.forEach((p) => (p.x -= 2.4));
        pipesRef.current = pipesRef.current.filter((p) => p.x + p.width > -50);

        for (const p of pipesRef.current) {
          const birdBox = { x: bird.x, y: bird.y, w: bird.w, h: bird.h };
          const topPipe = { x: p.x, y: 0, w: p.width, h: p.topH };
          const bottomPipe = { x: p.x, y: p.topH + p.gap, w: p.width, h: canvas.height - (p.topH + p.gap) };
          if (rectIntersect(birdBox, topPipe) || rectIntersect(birdBox, bottomPipe)) {
            endGame();
            break;
          }

          if (!p.counted && p.x + p.width < bird.x) {
            p.counted = true;
            const newScore = score + 1;
            setScore(newScore);
            setCoins((c) => c + 1);
            const next = unlockedSkins[Math.floor(Math.random() * unlockedSkins.length)];
            setMemeIndex(next);
            if (newScore >= 50) {
              endGame(true);
            }
          }
        }
      }

      draw(ctx, canvas);

      animationRef.current = requestAnimationFrame(loop);
    }

    animationRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationRef.current);
  }, [running, gameOver, score, unlockedSkins]);

  function endGame(win = false) {
    setGameOver(true);
    setRunning(false);
  }

  function rectIntersect(a, b) {
    return !(a.x + a.w < b.x || a.x > b.x + b.w || a.y + a.h < b.y || a.y > b.y + b.h);
  }

  function draw(ctx, canvas) {
    ctx.fillStyle = "#87CEEB";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#6B8E23";
    ctx.fillRect(0, canvas.height - 40, canvas.width, 40);

    ctx.fillStyle = "#228B22";
    pipesRef.current.forEach((p) => {
      ctx.fillRect(p.x, 0, p.width, p.topH);
      ctx.fillRect(p.x, p.topH + p.gap, p.width, canvas.height - (p.topH + p.gap) - 40);
    });

    const bird = birdRef.current;
    const img = imagesRef.current[memeIndex];
    if (img && img.complete) {
      ctx.drawImage(img, bird.x, bird.y, bird.w, bird.h);
    } else {
      ctx.fillStyle = "yellow";
      ctx.beginPath();
      ctx.arc(bird.x + bird.w / 2, bird.y + bird.h / 2, bird.w / 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "black";
    ctx.font = "20px sans-serif";
    ctx.fillText(`Score: ${score}`, 10, 30);
    ctx.fillText(`Coins: ${coins}`, 10, 55);

    // Draw coin icon with "נבו"
    ctx.fillStyle = "gold";
    ctx.beginPath();
    ctx.arc(70, 48, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "black";
    ctx.font = "10px sans-serif";
    ctx.fillText("נבו", 63, 52);

    if (gameOver) {
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "white";
      ctx.textAlign = "center";
      ctx.font = "36px sans-serif";
      if (score >= 50) {
        ctx.fillText("נבו המלך", canvas.width / 2, canvas.height / 2 - 10);
      } else {
        ctx.fillText("Game Over", canvas.width / 2, canvas.height / 2 - 10);
      }
      ctx.font = "18px sans-serif";
      ctx.fillText(`Final score: ${score}`, canvas.width / 2, canvas.height / 2 + 30);
      ctx.textAlign = "left";
    }
  }

  return (
    <div className="p-4 max-w-xl mx-auto">
      <h1 className="text-2xl mb-2">Flupy Bird — מטבעות ופתיחת דמויות</h1>
      <p className="mb-2">כל נקודה = מטבע אחד. פתח דמויות שונות עם המטבעות שלך!</p>

      <div className="bg-white rounded-2xl shadow p-2">
        <canvas
          ref={canvasRef}
          width={480}
          height={360}
          className="block mx-auto cursor-pointer"
          onClick={() => {
            if (!running && !gameOver) startGame();
            if (gameOver) startGame();
            flap();
          }}
        />

        <div className="flex items-center justify-between mt-3">
          <div>
            <button className="px-3 py-1 rounded-2xl shadow-sm border" onClick={() => { if (!running) startGame(); }}>Start</button>
            <button className="ml-2 px-3 py-1 rounded-2xl shadow-sm border" onClick={() => { stopGame(); }}>Stop</button>
            <button className="ml-2 px-3 py-1 rounded-2xl shadow-sm border" onClick={() => { startGame(); }}>Restart</button>
          </div>
          <div className="text-lg">ניקוד: {score} | מטבעות: {coins}</div>
        </div>
      </div>
    </div>
  );
}
