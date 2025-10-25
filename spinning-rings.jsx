const SpinningRings = () => {
  const canvasRef = React.useRef(null);
  const [seed, setSeed] = React.useState('');
  const [mode, setMode] = React.useState('全体'); // '全体', '左部', '上部'
  const [isPaused, setIsPaused] = React.useState(false);
  const [rings, setRings] = React.useState([]);
  const [showCopied, setShowCopied] = React.useState(false);
  const animationRef = React.useRef(null);

  // パターンの種類
  const PATTERNS = ['ドット', 'ストライプ', 'チェッカー', '波線', '三角'];

  // シード値から輪の設定を生成
  const generateRings = React.useCallback((seedValue) => {
    const rng = new Math.seedrandom(seedValue);
    const ringCount = Math.floor(rng() * 6) + 3; // 3-8個
    const newRings = [];

    for (let i = 0; i < ringCount; i++) {
      const color1 = `hsl(${Math.floor(rng() * 360)}, ${70 + rng() * 30}%, ${40 + rng() * 20}%)`;
      const color2 = `hsl(${Math.floor(rng() * 360)}, ${70 + rng() * 30}%, ${40 + rng() * 20}%)`;

      newRings.push({
        radius: 50 + i * 40 + rng() * 20,
        thickness: 20 + rng() * 30,
        speed: (rng() - 0.5) * 2, // -1 ~ 1
        pattern: PATTERNS[Math.floor(rng() * PATTERNS.length)],
        color1,
        color2,
        angle: rng() * Math.PI * 2,
      });
    }

    return newRings;
  }, []);

  // 初期化とURLパラメータからのシード値取得
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlSeed = params.get('seed');
    const initialSeed = urlSeed || Math.random().toString(36).substring(2, 15);

    setSeed(initialSeed);
    setRings(generateRings(initialSeed));
  }, [generateRings]);

  // 新規シード生成
  const generateNewSeed = () => {
    const newSeed = Math.random().toString(36).substring(2, 15);
    setSeed(newSeed);
    setRings(generateRings(newSeed));
    setIsPaused(false);

    // URLを更新
    const url = new URL(window.location);
    url.searchParams.set('seed', newSeed);
    window.history.pushState({}, '', url);
  };

  // URL共有
  const shareURL = async () => {
    const url = new URL(window.location);
    url.searchParams.set('seed', seed);
    const urlString = url.toString();

    try {
      await navigator.clipboard.writeText(urlString);
      setShowCopied(true);
      setTimeout(() => setShowCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // 輪の速度を更新
  const updateRingSpeed = (index, newSpeed) => {
    setRings(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], speed: newSpeed };
      return updated;
    });
  };

  // 輪の太さを更新
  const updateRingThickness = (index, newThickness) => {
    setRings(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], thickness: newThickness };
      return updated;
    });
  };

  // パターン描画関数
  const drawPattern = (ctx, ring, centerX, centerY, scale) => {
    const { radius, thickness, pattern, color1, color2, angle } = ring;
    const scaledRadius = radius * scale;
    const scaledThickness = thickness * scale;

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(angle);

    // パターンに応じた描画
    const segments = 24;
    const segmentAngle = (Math.PI * 2) / segments;

    for (let i = 0; i < segments; i++) {
      const startAngle = i * segmentAngle;
      const endAngle = (i + 1) * segmentAngle;
      const midAngle = (startAngle + endAngle) / 2;

      ctx.beginPath();
      ctx.arc(0, 0, scaledRadius, startAngle, endAngle);
      ctx.arc(0, 0, scaledRadius - scaledThickness, endAngle, startAngle, true);
      ctx.closePath();

      switch (pattern) {
        case 'ドット':
          ctx.fillStyle = i % 2 === 0 ? color1 : color2;
          ctx.fill();
          if (i % 2 === 0) {
            const dotX = Math.cos(midAngle) * (scaledRadius - scaledThickness / 2);
            const dotY = Math.sin(midAngle) * (scaledRadius - scaledThickness / 2);
            ctx.beginPath();
            ctx.arc(dotX, dotY, scaledThickness / 4, 0, Math.PI * 2);
            ctx.fillStyle = color2;
            ctx.fill();
          }
          break;

        case 'ストライプ':
          ctx.fillStyle = i % 2 === 0 ? color1 : color2;
          ctx.fill();
          break;

        case 'チェッカー':
          ctx.fillStyle = i % 3 === 0 ? color1 : color2;
          ctx.fill();
          break;

        case '波線':
          ctx.fillStyle = color1;
          ctx.fill();
          if (i % 2 === 0) {
            ctx.strokeStyle = color2;
            ctx.lineWidth = 2 * scale;
            ctx.stroke();
          }
          break;

        case '三角':
          ctx.fillStyle = i % 2 === 0 ? color1 : color2;
          ctx.fill();
          if (i % 3 === 0) {
            const r1 = scaledRadius - scaledThickness / 3;
            const r2 = scaledRadius - scaledThickness * 2 / 3;
            ctx.beginPath();
            ctx.moveTo(
              Math.cos(midAngle) * scaledRadius,
              Math.sin(midAngle) * scaledRadius
            );
            ctx.lineTo(
              Math.cos(startAngle) * r1,
              Math.sin(startAngle) * r1
            );
            ctx.lineTo(
              Math.cos(endAngle) * r1,
              Math.sin(endAngle) * r1
            );
            ctx.closePath();
            ctx.fillStyle = color2;
            ctx.fill();
          }
          break;
      }
    }

    ctx.restore();
  };

  // アニメーション
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || rings.length === 0) return;

    const ctx = canvas.getContext('2d');
    let animationId;

    const animate = () => {
      const width = canvas.width;
      const height = canvas.height;

      ctx.clearRect(0, 0, width, height);

      // 背景
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(0, 0, width, height);

      let centerX, centerY, scale;

      switch (mode) {
        case '全体':
          centerX = width / 2;
          centerY = height / 2;
          scale = Math.min(width, height) / (rings[rings.length - 1].radius * 2 + 100);
          break;
        case '左部':
          // 左側1/3を拡大
          centerX = width * 0.6;
          centerY = height / 2;
          scale = Math.min(width, height) / (rings[rings.length - 1].radius * 0.6);
          break;
        case '上部':
          // 上側1/3を拡大
          centerX = width / 2;
          centerY = height * 0.65;
          scale = Math.min(width, height) / (rings[rings.length - 1].radius * 0.6);
          break;
        default:
          centerX = width / 2;
          centerY = height / 2;
          scale = 1;
      }

      // 輪を描画
      rings.forEach((ring) => {
        drawPattern(ctx, ring, centerX, centerY, scale);
      });

      // 回転角度を更新
      if (!isPaused) {
        setRings(prev => prev.map(ring => ({
          ...ring,
          angle: ring.angle + ring.speed * 0.01
        })));
      }

      animationId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [rings, mode, isPaused]);

  // Canvas サイズ調整
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateSize = () => {
      const container = canvas.parentElement;
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
    };

    updateSize();
    window.addEventListener('resize', updateSize);

    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Canvasクリックで一時停止/再開
  const handleCanvasClick = () => {
    if (mode === '全体') {
      setIsPaused(prev => !prev);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
      {/* ヘッダー */}
      <div className="p-4 bg-gray-800 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm">
            <span className="text-gray-400">シード値:</span>
            <span className="ml-2 font-mono text-blue-400">{seed}</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={shareURL}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg text-sm font-medium transition-colors"
            >
              共有
            </button>
            <button
              onClick={generateNewSeed}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-sm font-medium transition-colors"
            >
              新規
            </button>
          </div>
        </div>
        {showCopied && (
          <div className="text-center text-green-400 text-sm">
            コピーしました
          </div>
        )}
      </div>

      {/* Canvas */}
      <div className="flex-1 relative" onClick={handleCanvasClick}>
        <canvas
          ref={canvasRef}
          className="w-full h-full cursor-pointer"
        />
        {mode === '全体' && isPaused && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-black bg-opacity-50 px-6 py-3 rounded-lg text-lg">
              一時停止中
            </div>
          </div>
        )}
      </div>

      {/* コントロール */}
      <div className="bg-gray-800 p-4">
        {/* モード切替 */}
        <div className="flex gap-2 mb-4">
          {['全体', '左部', '上部'].map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-3 rounded-lg font-medium transition-colors ${
                mode === m
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {/* スライダー */}
        {mode === '左部' && (
          <div className="space-y-3 max-h-64 overflow-y-auto">
            <div className="text-sm text-gray-400 mb-2">回転速度調整</div>
            {rings.map((ring, index) => (
              <div key={index} className="bg-gray-700 p-3 rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs" style={{ color: ring.color1 }}>
                    輪 {index + 1} ({ring.pattern})
                  </span>
                  <span className="text-xs text-gray-400">
                    {ring.speed.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="-5"
                  max="5"
                  step="0.1"
                  value={ring.speed}
                  onChange={(e) => updateRingSpeed(index, parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
            ))}
          </div>
        )}

        {mode === '上部' && (
          <div className="space-y-3 max-h-64 overflow-y-auto">
            <div className="text-sm text-gray-400 mb-2">太さ調整</div>
            {rings.map((ring, index) => (
              <div key={index} className="bg-gray-700 p-3 rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs" style={{ color: ring.color1 }}>
                    輪 {index + 1} ({ring.pattern})
                  </span>
                  <span className="text-xs text-gray-400">
                    {ring.thickness.toFixed(0)}px
                  </span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  step="1"
                  value={ring.thickness}
                  onChange={(e) => updateRingThickness(index, parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// アプリのマウント
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<SpinningRings />);
