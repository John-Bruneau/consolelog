/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { 
  Activity, 
  Trash2, 
  Play, 
  Settings, 
  Search, 
  ChevronDown, 
  ChevronUp,
  LineChart as ChartIcon,
  X as CloseIcon,
  Info,
  AlertTriangle,
  AlertCircle
} from 'lucide-react';

type LogLevel = 'INFO' | 'WARN' | 'ERROR';

interface LogEntry {
  id: string;
  timestamp: number;
  level: LogLevel;
  type: string;
  message: string;
  details?: any;
}

function formatTimecode(ms: number) {
  const hours = String(Math.floor(ms / 3600000)).padStart(2, '0');
  const minutes = String(Math.floor((ms % 3600000) / 60000)).padStart(2, '0');
  const seconds = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
  const milliseconds = String(ms % 1000).padStart(3, '0');
  return `${hours}:${minutes}:${seconds}.${milliseconds}`;
}

function formatDate(ms: number) {
  const d = new Date(ms);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  const milliseconds = String(d.getMilliseconds()).padStart(3, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}.${milliseconds}`;
}

export default function App() {
  const [now, setNow] = useState(Date.now());
  const startTimeRef = useRef(Date.now());
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const logContainerRef = useRef<HTMLDivElement>(null);
  const isScrolledUpRef = useRef(false);
  const [isScrolledUp, setIsScrolledUp] = useState(false);
  const lastMouseOverRef = useRef(0);
  const [command, setCommand] = useState('');
  const [filters, setFilters] = useState<Record<LogLevel, boolean>>({ INFO: true, WARN: true, ERROR: true });
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const [enableMouseOver, setEnableMouseOver] = useState(true);
  const [showVisualizer, setShowVisualizer] = useState(false);
  const [mathParams, setMathParams] = useState({
    alpha: 1, beta: 2, gamma: 2, delta: 1, epsilon: 0, zeta: 0,
    etat: 0, theta: 1, lota: 0, kappa: 0, lambda: 1, mu: 1,
    nu: 0, chi: 0, xi: 1, omicron: 0, pi: 1, rho: 1,
    sigma: 0, tau: 1, upsilon: 0, phi: 0, psi: 1, omega: 0
  });
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [systemStats, setSystemStats] = useState({ cpu: 0, mem: 0, net: 0 });
  const [isAutoCalculating, setIsAutoCalculating] = useState(false);
  const [autoRefreshSpeed, setAutoRefreshSpeed] = useState(100);
  const [isAutoSpeedOscillating, setIsAutoSpeedOscillating] = useState(false);
  const [oscillationSpeed, setOscillationSpeed] = useState(1.0);
  const autoRefreshSpeedRef = useRef(autoRefreshSpeed);
  const lastTickRef = useRef<number>(0);
  const speedDirectionRef = useRef<number>(1);

  const addLog = useCallback((level: LogLevel, type: string, message: string, details?: any) => {
    setLogs(prev => {
      const newLogs = [...prev, {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        level,
        type,
        message,
        details
      }];
      if (newLogs.length > 1000) {
        return newLogs.slice(newLogs.length - 1000);
      }
      return newLogs;
    });
  }, []);

  useEffect(() => {
    autoRefreshSpeedRef.current = autoRefreshSpeed;
  }, [autoRefreshSpeed]);

  useEffect(() => {
    if (!isAutoSpeedOscillating) return;
    let animationFrameId: number;
    let lastTime = performance.now();

    const loop = (timestamp: number) => {
      const delta = timestamp - lastTime;
      lastTime = timestamp;

      setAutoRefreshSpeed(prev => {
        const target = speedDirectionRef.current === 1 ? 10000 : 16;
        const diff = Math.abs(target - prev);
        
        // Dynamic speed: faster when refresh rate is fast (low ms), slower when slow (high ms)
        // We use a square root scaling to keep it smooth but responsive
        const dynamicFactor = 100 / Math.sqrt(Math.max(prev, 16));
        const baseSpeed = Math.max(diff / (400 / oscillationSpeed), 0.1 * oscillationSpeed);
        const speedOfChange = baseSpeed * (1 + (dynamicFactor * 0.5));
        
        let next = prev + (speedOfChange * delta) * speedDirectionRef.current;
        
        if (next >= 10000) {
          next = 10000;
          speedDirectionRef.current = -1;
        } else if (next <= 16) {
          next = 16;
          speedDirectionRef.current = 1;
        }
        return next;
      });

      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isAutoSpeedOscillating]);

  useEffect(() => {
    if (!isAutoCalculating) return;
    let animationFrameId: number;
    
    const loop = (timestamp: number) => {
      if (timestamp - lastTickRef.current >= autoRefreshSpeedRef.current) {
        lastTickRef.current = timestamp;
        
        // Reverse the speed oscillation direction instantly on each tick
        speedDirectionRef.current *= -1;
        addLog('INFO', 'SYSTEM', `Speed oscillation reversed: ${speedDirectionRef.current === 1 ? 'INCREASING' : 'DECREASING'}`);
        
        const limit = 17 * Math.pow(2, 16);
        const randomMin = -Math.random() * limit;
        const randomMax = Math.random() * limit;
        const getRand = () => randomMin + Math.random() * (randomMax - randomMin);
        const getPosRand = () => Math.random() * Math.abs(randomMax);
        
        let vals = {
          alpha: getRand(), beta: getPosRand(), gamma: getPosRand(), delta: getRand(),
          epsilon: getRand(), zeta: getRand(), etat: getRand(), theta: getRand(),
          lota: getRand(), kappa: getRand(), lambda: getRand(), mu: getRand(),
          nu: getRand(), chi: getRand(), xi: getPosRand(), omicron: getRand(),
          pi: getRand(), rho: getRand(), sigma: getRand(), tau: getRand(),
          upsilon: getRand(), phi: getRand(), psi: getRand(), omega: getRand(),
        };
        
        const sum = Object.values(vals).reduce((acc, val) => acc + Math.abs(val), 0);
        if (sum > limit) {
          const scale = limit / sum;
          for (const key in vals) {
            vals[key as keyof typeof vals] *= scale;
          }
        }
        
        // Format to 2 decimals
        for (const key in vals) {
          vals[key as keyof typeof vals] = parseFloat(vals[key as keyof typeof vals].toFixed(2));
        }
        
        setMathParams(vals);
      }
      animationFrameId = requestAnimationFrame(loop);
    };
    
    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isAutoCalculating, addLog]);

  const chartData = useMemo(() => {
    const data = [];
    const { alpha, beta, gamma, delta, epsilon, zeta, etat, theta, lota, kappa, lambda, mu, nu, chi, xi, omicron, pi, rho, sigma, tau, upsilon, phi, psi, omega } = mathParams;
    const limit = 17 * Math.pow(2, 16);
    for (let t = -2; t <= 8; t += 0.5) {
      let val = 
        alpha * Math.pow(beta, Math.pow(gamma, -delta * (t - zeta))) 
        - epsilon 
        + etat * Math.cos(theta * t - lota) 
        + kappa * Math.log(Math.abs(lambda * t * t + mu)) 
        + nu * Math.pow(Math.abs(t), xi) 
        + omicron * Math.exp(-pi * t) * Math.cos(rho * t) 
        + sigma * Math.tanh(tau * t - upsilon) 
        + phi 
        + chi * Math.sin(psi * t - omega);
      
      if (isNaN(val)) val = 0;
      if (val > limit) val = limit;
      if (val < -limit) val = -limit;

      data.push({
        t: t.toFixed(1),
        value: parseFloat(val.toFixed(4))
      });
    }
    return data;
  }, [mathParams]);

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = command.trim();
    if (!cmd) return;
    
    addLog('INFO', 'COMMAND', cmd);
    setHistory(prev => [cmd, ...prev].slice(0, 50));
    setHistoryIndex(-1);

    if (cmd.startsWith('/get')) {
      addLog('INFO', 'ACTION', 'Initiating GET request via command');
      loggedFetch('https://jsonplaceholder.typicode.com/todos/1');
    } else if (cmd.startsWith('/post')) {
      addLog('INFO', 'ACTION', 'Initiating POST request via command');
      loggedFetch('https://jsonplaceholder.typicode.com/posts', { method: 'POST', body: JSON.stringify({ test: 1 }) });
    } else if (cmd.startsWith('/wrote')) {
      addLog('INFO', 'WROTE', 'Writing to local storage via command...', { key: 'test_file', size: '1kb' });
      localStorage.setItem('test_file', '1'.repeat(1024));
      addLog('INFO', 'WROTE_SUCCESS', 'Write complete');
    } else if (cmd.startsWith('/readed')) {
      addLog('INFO', 'READED', 'Reading from local storage via command...', { key: 'test_file' });
      const data = localStorage.getItem('test_file');
      addLog('INFO', 'READED_SUCCESS', `Read ${data?.length || 0} bytes`);
    } else if (cmd.startsWith('/warn')) {
      addLog('WARN', 'TEST', 'This is a test warning');
    } else if (cmd.startsWith('/error')) {
      addLog('ERROR', 'TEST', 'This is a test error');
    } else if (cmd.startsWith('/all')) {
      addLog('INFO', 'ACTION', 'Initiating ALL tests (1/-1)²');
      loggedFetch('https://jsonplaceholder.typicode.com/todos/1');
      loggedFetch('https://jsonplaceholder.typicode.com/posts', { method: 'POST', body: JSON.stringify({ test: 1 }) });
      localStorage.setItem('test_file', '1'.repeat(1024));
      addLog('INFO', 'WROTE_SUCCESS', 'Write complete');
      const data = localStorage.getItem('test_file');
      addLog('INFO', 'READED_SUCCESS', `Read ${data?.length || 0} bytes`);
      addLog('WARN', 'TEST', 'This is a test warning');
      addLog('ERROR', 'TEST', 'This is a test error');
    } else if (cmd.startsWith('/clear')) {
      setLogs([]);
      addLog('INFO', 'SYSTEM', 'Console cleared via command');
    } else if (cmd.startsWith('/xyz')) {
      const limit = 17 * Math.pow(2, 16);
      const min = -Math.random() * limit;
      const max = Math.random() * limit;
      let x = min + Math.random() * (max - min);
      let y = min + Math.random() * (max - min);
      let z = min + Math.random() * (max - min);
      const sum = Math.abs(x) + Math.abs(y) + Math.abs(z);
      if (sum > limit) {
        const scale = limit / sum;
        x *= scale; y *= scale; z *= scale;
      }
      addLog('INFO', 'DECRYPT_GET', `Extracting spatial vectors from GET payload: x=${x.toFixed(2)}, y=${y.toFixed(2)}, z=${z.toFixed(2)}`, { x: x.toFixed(2), y: y.toFixed(2), z: z.toFixed(2) });
    } else if (cmd.startsWith('/a-b')) {
      const parts = cmd.split(' ');
      const a = parts[1] ? parseFloat(parts[1]) : Math.floor(Math.random() * 100);
      const b = parts[2] ? parseFloat(parts[2]) : Math.floor(Math.random() * 100);
      const result = a - b;
      addLog('INFO', 'DECRYPT_POST', `Calculating byte offset delta in POST stream: ${a} - ${b} = ${result}`, { offsetA: a, offsetB: b, delta: result });
    } else if (cmd.startsWith('/a-e-xyz')) {
      const a = Math.floor(Math.random() * 100);
      const b = Math.floor(Math.random() * 100);
      const c = Math.floor(Math.random() * 100);
      const d = Math.floor(Math.random() * 100);
      const e = Math.floor(Math.random() * 100);
      const limit = 17 * Math.pow(2, 16);
      const min = -Math.random() * limit;
      const max = Math.random() * limit;
      let x = min + Math.random() * (max - min);
      let y = min + Math.random() * (max - min);
      let z = min + Math.random() * (max - min);
      const sum = Math.abs(x) + Math.abs(y) + Math.abs(z);
      if (sum > limit) {
        const scale = limit / sum;
        x *= scale; y *= scale; z *= scale;
      }
      addLog('INFO', 'DECRYPT_ALL', `Full packet decryption (GET/POST): Headers A-E=[${a},${b},${c},${d},${e}] | Vectors X-Y-Z=[${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}]`, { headers: {a, b, c, d, e}, vectors: {x: x.toFixed(2), y: y.toFixed(2), z: z.toFixed(2)} });
    } else if (cmd.startsWith('/math')) {
      const parts = cmd.split(' ');
      const p = (index: number, def: number) => parts[index] !== undefined ? parseFloat(parts[index]) || def : def;
      setMathParams({
        alpha: p(1, 1), beta: p(2, 2), gamma: p(3, 2), delta: p(4, 1), epsilon: p(5, 0), zeta: p(6, 0),
        etat: p(7, 0), theta: p(8, 1), lota: p(9, 0), kappa: p(10, 0), lambda: p(11, 1), mu: p(12, 1),
        nu: p(13, 0), chi: p(14, 0), xi: p(15, 1), omicron: p(16, 0), pi: p(17, 1), rho: p(18, 1),
        sigma: p(19, 0), tau: p(20, 1), upsilon: p(21, 0), phi: p(22, 0), psi: p(23, 1), omega: p(24, 0)
      });
      setShowVisualizer(true);
      addLog('INFO', 'CRYPTO_VIS', `Visualizing cryptographic token decay function with 24 parameters.`);
    }

    setCommand('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyIndex < history.length - 1) {
        const newIndex = historyIndex + 1;
        setHistoryIndex(newIndex);
        setCommand(history[newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setCommand(history[newIndex]);
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setCommand('');
      }
    }
  };

  const clearLogs = () => {
    setLogs([]);
    addLog('INFO', 'SYSTEM', 'Console cleared');
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setSystemStats({
        cpu: Math.floor(Math.random() * 30) + 5,
        mem: Math.floor(Math.random() * 20) + 40,
        net: Math.floor(Math.random() * 100)
      });
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let animationFrameId: number;
    const update = () => {
      setNow(Date.now());
      animationFrameId = requestAnimationFrame(update);
    };
    update();
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  useEffect(() => {
    if (autoScroll && !isScrolledUpRef.current && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const handleScroll = () => {
    if (!logContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = logContainerRef.current;
    const isUp = scrollHeight - scrollTop - clientHeight > 10;
    isScrolledUpRef.current = isUp;
    setIsScrolledUp(isUp);
  };

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      addLog('INFO', 'CLICK', `x:${e.clientX} y:${e.clientY}`, { target: target.tagName, id: target.id, className: target.className });
    };

    const handleMouseOver = (e: MouseEvent) => {
      if (!enableMouseOver || isScrolledUpRef.current) return;
      
      const currentTime = Date.now();
      if (currentTime - lastMouseOverRef.current < 100) return;
      lastMouseOverRef.current = currentTime;
      
      const target = e.target as HTMLElement;
      addLog('INFO', 'MOUSEOVER', `target: ${target.tagName}`, { id: target.id, className: target.className });
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      addLog('INFO', 'DROP', `x:${e.clientX} y:${e.clientY}`);
    };
    
    const handleDragOver = (e: DragEvent) => {
        e.preventDefault();
    }

    window.addEventListener('click', handleClick);
    window.addEventListener('mouseover', handleMouseOver);
    window.addEventListener('drop', handleDrop);
    window.addEventListener('dragover', handleDragOver);

    return () => {
      window.removeEventListener('click', handleClick);
      window.removeEventListener('mouseover', handleMouseOver);
      window.removeEventListener('drop', handleDrop);
      window.removeEventListener('dragover', handleDragOver);
    };
  }, [addLog]);

  const loggedFetch = useCallback(async (...args: Parameters<typeof fetch>) => {
    const [resource, config] = args;
    const method = config?.method || 'GET';
    const url = typeof resource === 'string' ? resource : (resource instanceof Request ? resource.url : String(resource));
    addLog('INFO', 'API_SEND', `${method} ${url}`);
    try {
      const response = await fetch(...args);
      if (!response.ok) {
        addLog('WARN', 'API_WARN', `${method} ${url} - Status: ${response.status}`);
      } else {
        addLog('INFO', 'API_SUCCESS', `${method} ${url} - Status: ${response.status}`);
      }
      return response;
    } catch (error) {
      addLog('ERROR', 'API_ERROR', `${method} ${url} - ${error}`);
      throw error;
    }
  }, [addLog]);

  const elapsed = now - startTimeRef.current;

  return (
    <div className="h-screen w-full flex flex-col bg-black overflow-hidden font-sans">
      <div className="bg-gray-900 p-2 border-b border-gray-800 flex gap-2 shrink-0 z-10">
        <button 
          className="px-3 py-1 bg-blue-900/50 text-blue-400 border border-blue-800 rounded text-xs hover:bg-blue-800/50 transition-colors cursor-pointer" 
          onClick={(e) => {
            e.stopPropagation();
            addLog('INFO', 'ACTION', 'Initiating GET request');
            loggedFetch('https://jsonplaceholder.typicode.com/todos/1');
          }}
        >
          Test GET
        </button>
        <button 
          className="px-3 py-1 bg-green-900/50 text-green-400 border border-green-800 rounded text-xs hover:bg-green-800/50 transition-colors cursor-pointer" 
          onClick={(e) => {
            e.stopPropagation();
            addLog('INFO', 'ACTION', 'Initiating POST request');
            loggedFetch('https://jsonplaceholder.typicode.com/posts', { method: 'POST', body: JSON.stringify({ test: 1 }) });
          }}
        >
          Test POST
        </button>
        <button 
          className="px-3 py-1 bg-purple-900/50 text-purple-400 border border-purple-800 rounded text-xs hover:bg-purple-800/50 transition-colors cursor-pointer" 
          onClick={(e) => {
            e.stopPropagation();
            addLog('INFO', 'WROTE', 'Writing to local storage...', { key: 'test_file', size: '1kb' });
            localStorage.setItem('test_file', '1'.repeat(1024));
            addLog('INFO', 'WROTE_SUCCESS', 'Write complete');
          }}
        >
          Test Wrote
        </button>
        <button 
          className="px-3 py-1 bg-yellow-900/50 text-yellow-400 border border-yellow-800 rounded text-xs hover:bg-yellow-800/50 transition-colors cursor-pointer" 
          onClick={(e) => {
            e.stopPropagation();
            addLog('INFO', 'READED', 'Reading from local storage...', { key: 'test_file' });
            const data = localStorage.getItem('test_file');
            addLog('INFO', 'READED_SUCCESS', `Read ${data?.length || 0} bytes`);
          }}
        >
          Test Readed
        </button>
        <button 
          className="px-3 py-1 bg-gray-800/50 text-white border border-gray-600 rounded text-xs hover:bg-gray-700/50 transition-colors cursor-pointer font-bold" 
          onClick={(e) => {
            e.stopPropagation();
            addLog('INFO', 'DECRYPT_INIT', 'Initiating Full Decryption Cycle (1/-1)²');
            loggedFetch('https://jsonplaceholder.typicode.com/todos/1');
            loggedFetch('https://jsonplaceholder.typicode.com/posts', { method: 'POST', body: JSON.stringify({ test: 1 }) });
            localStorage.setItem('test_file', '1'.repeat(1024));
            addLog('INFO', 'WROTE_SUCCESS', 'Write complete');
            const data = localStorage.getItem('test_file');
            addLog('INFO', 'READED_SUCCESS', `Read ${data?.length || 0} bytes`);
            addLog('INFO', 'DECRYPT_GET', `Extracting spatial vectors from GET payload: x=42.00, y=7.00, z=3.14`, { x: 42, y: 7, z: 3.14 });
            addLog('INFO', 'DECRYPT_POST', `Calculating byte offset delta in POST stream: 10 - 4 = 6`, { offsetA: 10, offsetB: 4, delta: 6 });
            addLog('INFO', 'DECRYPT_ALL', `Full packet decryption: Headers A-E=[1,2,3,4,5] | Vectors X-Y-Z=[1.11,2.22,3.33]`, { headers: {a: 1, b: 2, c: 3, d: 4, e: 5}, vectors: {x: 1.11, y: 2.22, z: 3.33} });
            addLog('WARN', 'CRYPTO_WARN', 'Weak entropy detected in POST stream');
            addLog('ERROR', 'CRYPTO_ERR', 'Failed to decrypt sector 7G');
          }}
        >
          Decrypt All (1/-1)²
        </button>

        <button 
          className="px-3 py-1 bg-pink-900/50 text-pink-400 border border-pink-800 rounded text-xs hover:bg-pink-800/50 transition-colors cursor-pointer" 
          onClick={(ev) => {
            ev.stopPropagation();
            const a = Math.floor(Math.random() * 100);
            const b = Math.floor(Math.random() * 100);
            const c = Math.floor(Math.random() * 100);
            const d = Math.floor(Math.random() * 100);
            const e = Math.floor(Math.random() * 100);
            const x = (Math.random() * 100).toFixed(2);
            const y = (Math.random() * 100).toFixed(2);
            const z = (Math.random() * 100).toFixed(2);
            addLog('INFO', 'DECRYPT_ALL', `Full packet decryption (GET/POST): Headers A-E=[${a},${b},${c},${d},${e}] | Vectors X-Y-Z=[${x},${y},${z}]`, { headers: {a, b, c, d, e}, vectors: {x, y, z} });
          }}
        >
          Decrypt A-E-XYZ
        </button>

        <button 
          className="px-3 py-1 bg-orange-900/50 text-orange-400 border border-orange-800 rounded text-xs hover:bg-orange-800/50 transition-colors cursor-pointer" 
          onClick={(e) => {
            e.stopPropagation();
            const a = Math.floor(Math.random() * 100);
            const b = Math.floor(Math.random() * 100);
            addLog('INFO', 'DECRYPT_POST', `Calculating byte offset delta in POST stream: ${a} - ${b} = ${a - b}`, { offsetA: a, offsetB: b, delta: a - b });
          }}
        >
          Decrypt A-B (POST)
        </button>

        <button 
          className="px-3 py-1 bg-teal-900/50 text-teal-400 border border-teal-800 rounded text-xs hover:bg-teal-800/50 transition-colors cursor-pointer" 
          onClick={(e) => {
            e.stopPropagation();
            const x = (Math.random() * 100).toFixed(2);
            const y = (Math.random() * 100).toFixed(2);
            const z = (Math.random() * 100).toFixed(2);
            addLog('INFO', 'DECRYPT_GET', `Extracting spatial vectors from GET payload: x=${x}, y=${y}, z=${z}`, { x, y, z });
          }}
        >
          Decrypt XYZ (GET)
        </button>

        <button 
          className="px-3 py-1 bg-indigo-900/50 text-indigo-400 border border-indigo-800 rounded text-[10px] hover:bg-indigo-800/50 transition-colors cursor-pointer flex items-center gap-1 max-w-[400px] truncate" 
          onClick={(e) => {
            e.stopPropagation();
            setShowVisualizer(!showVisualizer);
            addLog('INFO', 'UI', `${showVisualizer ? 'Closing' : 'Opening'} Crypto Visualizer`);
          }}
          title="alpha beta gamma delta epsilon zeta etat theta lota kappa lambda mu nu chi xi omicron pi rho sigma tau upsilon phi psi omega"
        >
          <ChartIcon size={12} className="shrink-0" />
          <span className="truncate">alpha beta gamma delta epsilon zeta etat theta lota kappa lambda mu nu chi xi omicron pi rho sigma tau upsilon phi psi omega</span>
        </button>

        <button 
          className="px-3 py-1 bg-red-900/30 text-red-400 border border-red-900/50 rounded text-xs hover:bg-red-900/50 transition-colors cursor-pointer flex items-center gap-1" 
          onClick={(e) => {
            e.stopPropagation();
            clearLogs();
          }}
        >
          <Trash2 size={12} />
          Clear
        </button>

        <div className="flex items-center gap-2 ml-4 border-l border-gray-700 pl-4">
          <span className="text-gray-500 text-[10px] uppercase font-bold tracking-wider">Levels:</span>
          <div className="flex bg-gray-900/50 rounded-md p-1 border border-gray-800 gap-1">
            {(['INFO', 'WARN', 'ERROR'] as LogLevel[]).map(lvl => {
              const isActive = filters[lvl];
              const config = {
                INFO: {
                  icon: Info,
                  activeClass: 'bg-green-500/20 text-green-400 border-green-500/50 shadow-[0_0_10px_rgba(34,197,94,0.15)]',
                  inactiveClass: 'text-gray-500 border-transparent hover:text-gray-400 hover:bg-gray-800/50'
                },
                WARN: {
                  icon: AlertTriangle,
                  activeClass: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50 shadow-[0_0_10px_rgba(234,179,8,0.15)]',
                  inactiveClass: 'text-gray-500 border-transparent hover:text-gray-400 hover:bg-gray-800/50'
                },
                ERROR: {
                  icon: AlertCircle,
                  activeClass: 'bg-red-500/20 text-red-400 border-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.15)]',
                  inactiveClass: 'text-gray-500 border-transparent hover:text-gray-400 hover:bg-gray-800/50'
                }
              };
              const { icon: Icon, activeClass, inactiveClass } = config[lvl];
              return (
                <button
                  key={lvl}
                  onClick={() => setFilters(prev => ({ ...prev, [lvl]: !prev[lvl] }))}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[10px] font-bold transition-all border ${isActive ? activeClass : inactiveClass}`}
                  title={`${isActive ? 'Hide' : 'Show'} ${lvl} logs`}
                >
                  <Icon size={12} className={isActive ? '' : 'opacity-50'} />
                  {lvl}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 ml-4 border-l border-gray-700 pl-4">
          <span className="text-gray-500 text-[10px] uppercase font-bold tracking-wider">Options:</span>
          <div className="flex bg-gray-900/50 rounded-md p-1 border border-gray-800 gap-1">
            <button 
              onClick={() => setAutoScroll(!autoScroll)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[10px] font-bold transition-all border ${autoScroll ? 'bg-blue-500/20 text-blue-400 border-blue-500/50 shadow-[0_0_10px_rgba(59,130,246,0.15)]' : 'text-gray-500 border-transparent hover:text-gray-400 hover:bg-gray-800/50'}`}
              title={`${autoScroll ? 'Disable' : 'Enable'} auto-scroll`}
            >
              <ChevronDown size={12} className={autoScroll ? 'animate-bounce' : 'opacity-50'} />
              Auto-scroll
            </button>
            <button 
              onClick={() => setEnableMouseOver(!enableMouseOver)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[10px] font-bold transition-all border ${enableMouseOver ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/50 shadow-[0_0_10px_rgba(99,102,241,0.15)]' : 'text-gray-500 border-transparent hover:text-gray-400 hover:bg-gray-800/50'}`}
              title={`${enableMouseOver ? 'Disable' : 'Enable'} mouseover logging`}
            >
              <Activity size={12} className={enableMouseOver ? 'animate-pulse' : 'opacity-50'} />
              Mouseover
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 ml-4 border-l border-gray-700 pl-4">
          <span className="text-gray-400 text-xs shrink-0">Type:</span>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded px-2 py-0.5 text-xs text-gray-300 outline-none focus:border-blue-500"
          >
            <option value="">All Types</option>
            {Array.from(new Set(logs.map(l => l.type))).sort().map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 ml-4 border-l border-gray-700 pl-4 flex-1 max-w-xs">
          <span className="text-gray-400 text-xs shrink-0">Search:</span>
          <input 
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded px-2 py-0.5 text-xs text-gray-300 w-full outline-none focus:border-blue-500"
            placeholder="Filter logs..."
          />
        </div>
        
        {isScrolledUp && (
            <div className="ml-auto text-yellow-500 text-xs flex items-center px-2 bg-yellow-900/20 rounded border border-yellow-900/50">
                SCROLL PAUSED (Mouseover logging disabled)
            </div>
        )}
      </div>

      {showVisualizer && (
        <div className="bg-gray-900 border-b border-gray-800 p-4 h-48 shrink-0 relative">
          <div className="absolute top-2 right-2 flex gap-2 z-20 max-w-[60%] items-center">
            {isAutoCalculating && (
              <div className="flex items-center gap-2 mr-2 bg-gray-800 px-2 py-1 rounded border border-gray-700">
                <button
                  onClick={() => setIsAutoSpeedOscillating(!isAutoSpeedOscillating)}
                  className={`px-2 py-0.5 rounded text-[9px] font-bold transition-colors border ${isAutoSpeedOscillating ? 'bg-purple-900/50 text-purple-400 border-purple-800' : 'bg-gray-700 text-gray-400 border-gray-600 hover:bg-gray-600'}`}
                >
                  Auto Speed: {isAutoSpeedOscillating ? 'ON' : 'OFF'}
                </button>
                <div className="flex items-center gap-1">
                  <input 
                    type="number"
                    min="16"
                    max="10000"
                    value={Math.round(autoRefreshSpeed)}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      if (!isNaN(val)) {
                        setAutoRefreshSpeed(Math.min(Math.max(val, 16), 10000));
                        if (isAutoSpeedOscillating) setIsAutoSpeedOscillating(false);
                      }
                    }}
                    className="bg-gray-900/50 text-indigo-400 text-[10px] w-12 px-1 py-0.5 rounded border border-gray-700 focus:outline-none focus:border-indigo-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <span className="text-[9px] text-gray-500 mr-1">ms</span>
                </div>
                <input 
                  type="range" 
                  min="16" 
                  max="10000" 
                  step="1"
                  value={autoRefreshSpeed} 
                  onChange={(e) => {
                    setAutoRefreshSpeed(parseInt(e.target.value));
                    if (isAutoSpeedOscillating) setIsAutoSpeedOscillating(false);
                  }}
                  className="w-16 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                {isAutoSpeedOscillating && (
                  <div className="flex items-center gap-2 ml-2 pl-2 border-l border-gray-700">
                    <span className="text-[9px] text-purple-400 uppercase font-bold whitespace-nowrap">Osc. Speed:</span>
                    <input 
                      type="range" 
                      min="0.1" 
                      max="5" 
                      step="0.1"
                      value={oscillationSpeed} 
                      onChange={(e) => setOscillationSpeed(parseFloat(e.target.value))}
                      className="w-12 h-1 bg-purple-900/30 rounded-lg appearance-none cursor-pointer accent-purple-500"
                    />
                    <span className="text-[9px] text-purple-400 w-6">{oscillationSpeed.toFixed(1)}x</span>
                  </div>
                )}
              </div>
            )}
            <button
              onClick={() => {
                const nextState = !isAutoCalculating;
                setIsAutoCalculating(nextState);
                setIsAutoSpeedOscillating(nextState);
              }}
              className={`px-2 py-1 rounded text-[10px] font-bold transition-colors h-fit border ${isAutoCalculating ? 'bg-green-900/50 text-green-400 border-green-800' : 'bg-gray-800 text-gray-400 border-gray-700 hover:bg-gray-700'}`}
            >
              {isAutoCalculating ? 'Auto: ON' : 'Auto: OFF'}
            </button>
            <button
              onClick={() => {
                const limit = 17 * Math.pow(2, 16);
                const randomMin = -Math.random() * limit;
                const randomMax = Math.random() * limit;
                const getRand = () => randomMin + Math.random() * (randomMax - randomMin);
                const getPosRand = () => Math.random() * Math.abs(randomMax);
                
                let vals = {
                  alpha: getRand(), beta: getPosRand(), gamma: getPosRand(), delta: getRand(),
                  epsilon: getRand(), zeta: getRand(), etat: getRand(), theta: getRand(),
                  lota: getRand(), kappa: getRand(), lambda: getRand(), mu: getRand(),
                  nu: getRand(), chi: getRand(), xi: getPosRand(), omicron: getRand(),
                  pi: getRand(), rho: getRand(), sigma: getRand(), tau: getRand(),
                  upsilon: getRand(), phi: getRand(), psi: getRand(), omega: getRand(),
                };
                
                const sum = Object.values(vals).reduce((acc, val) => acc + Math.abs(val), 0);
                if (sum > limit) {
                  const scale = limit / sum;
                  for (const key in vals) {
                    vals[key as keyof typeof vals] *= scale;
                  }
                }
                
                // Format to 2 decimals
                for (const key in vals) {
                  vals[key as keyof typeof vals] = parseFloat(vals[key as keyof typeof vals].toFixed(2));
                }
                
                setMathParams(vals);
              }}
              className="px-2 py-1 rounded text-[10px] font-bold transition-colors h-fit border bg-indigo-900/50 text-indigo-400 border-indigo-800 hover:bg-indigo-800/50"
            >
              Random
            </button>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 bg-black/50 px-2 py-1 rounded border border-gray-700 max-h-24 overflow-y-auto">
              {[
                { key: 'alpha', label: 'α' }, { key: 'beta', label: 'β' }, { key: 'gamma', label: 'γ' },
                { key: 'delta', label: 'δ' }, { key: 'epsilon', label: 'ε' }, { key: 'zeta', label: 'ζ' },
                { key: 'etat', label: 'η' }, { key: 'theta', label: 'θ' }, { key: 'lota', label: 'ι' },
                { key: 'kappa', label: 'κ' }, { key: 'lambda', label: 'λ' }, { key: 'mu', label: 'μ' },
                { key: 'nu', label: 'ν' }, { key: 'chi', label: 'χ' }, { key: 'xi', label: 'ξ' },
                { key: 'omicron', label: 'ο' }, { key: 'pi', label: 'π' }, { key: 'rho', label: 'ρ' },
                { key: 'sigma', label: 'σ' }, { key: 'tau', label: 'τ' }, { key: 'upsilon', label: 'υ' },
                { key: 'phi', label: 'φ' }, { key: 'psi', label: 'ψ' }, { key: 'omega', label: 'ω' }
              ].map(({ key, label }) => (
                <div key={key} className="flex items-center gap-1">
                  <span className="text-gray-400 text-[10px]">{label}:</span>
                  <input 
                    type="number" 
                    value={mathParams[key as keyof typeof mathParams]} 
                    onChange={e => setMathParams(p => ({ ...p, [key]: parseFloat(e.target.value) || 0 }))}
                    className="bg-transparent text-indigo-400 w-10 text-[10px] outline-none border-b border-gray-700 focus:border-indigo-500"
                  />
                </div>
              ))}
            </div>
            <button 
              onClick={() => setShowVisualizer(false)}
              className="p-1 hover:bg-gray-800 rounded text-gray-500 hover:text-white transition-colors h-fit"
            >
              <CloseIcon size={16} />
            </button>
          </div>
          
          <div className="absolute top-2 left-4 z-20">
            <h3 className="text-indigo-400 font-mono text-[10px] font-bold flex items-center gap-2">
              <Activity size={14} />
              f(t) = α·β^(γ^(-δ(t-ζ))) - ε + η·cos(θ·t-ι) + κ·ln|λ·t²+μ| + ν·|t|^ξ + ο·e^(-π·t)cos(ρ·t) + σ·tanh(τ·t-υ) + φ + χ·sin(ψ·t-ω)
            </h3>
          </div>

          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 30, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
              <XAxis 
                dataKey="t" 
                stroke="#9ca3af" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false}
                label={{ value: 't', position: 'insideBottomRight', offset: -5, fill: '#9ca3af', fontSize: 10 }}
              />
              <YAxis 
                stroke="#9ca3af" 
                fontSize={10} 
                tickLine={false} 
                axisLine={false}
                domain={['auto', 'auto']}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', fontSize: '10px' }}
                itemStyle={{ color: '#6366f1' }}
              />
              <Area 
                type="monotone" 
                dataKey="value" 
                stroke="#6366f1" 
                fillOpacity={1} 
                fill="url(#colorValue)" 
                strokeWidth={2}
                animationDuration={500}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      <div 
        className="flex-1 overflow-y-auto p-4 space-y-1"
        onScroll={handleScroll}
        ref={logContainerRef}
      >
        {logs.length === 0 && (
            <div className="text-gray-600 font-mono text-sm italic">
                En attente d'événements... (Survolez, cliquez, ou utilisez les boutons ci-dessus)
            </div>
        )}
        {logs
          .filter(log => filters[log.level])
          .filter(log => !typeFilter || log.type === typeFilter)
          .filter(log => {
            if (!searchTerm) return true;
            const searchLower = searchTerm.toLowerCase();
            return (
              log.message.toLowerCase().includes(searchLower) ||
              log.type.toLowerCase().includes(searchLower) ||
              (log.details && JSON.stringify(log.details).toLowerCase().includes(searchLower))
            );
          })
          .map(log => {
          const levelColors = {
            INFO: 'text-green-400',
            WARN: 'text-yellow-400',
            ERROR: 'text-red-400'
          };
          const bgColors = {
            INFO: 'hover:bg-gray-900/50',
            WARN: 'bg-yellow-900/10 hover:bg-yellow-900/30',
            ERROR: 'bg-red-900/10 hover:bg-red-900/30'
          };
          return (
            <div key={log.id} className={`font-mono text-sm px-1 rounded flex items-start ${bgColors[log.level]}`}>
              <span className="text-gray-500 w-32 shrink-0">[{formatTimecode(log.timestamp - startTimeRef.current)}]</span>
              <span className={`font-bold w-20 shrink-0 ${levelColors[log.level]}`}>[{log.level}]</span>
              <span className="text-blue-400 font-bold w-32 shrink-0">[{log.type}]</span>
              <span className={`${levelColors[log.level]} break-all`}>{log.message}</span>
              {log.details && (
                <span className="text-gray-500 ml-2 text-[11px] break-all">
                  {JSON.stringify(log.details)}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <form 
        onSubmit={handleCommandSubmit} 
        className="h-8 w-full bg-gray-900 border-t border-gray-800 flex items-center px-2 shrink-0"
      >
        <span className="text-green-500 font-mono text-sm mr-2">{'>'}</span>
        <input
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          className="flex-1 bg-transparent text-gray-300 font-mono text-sm outline-none"
          placeholder="Extré un echo (ex: /get, /post, /wrote, /readed, /xyz, /a-b, /a-e-xyz, /warn, /error, /all)..."
          onKeyDown={handleKeyDown}
        />
      </form>

      <div id="toolbar" className="h-10 w-full bg-gray-900 border-t border-gray-800 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <span className="text-gray-500 text-[10px] uppercase font-bold">CPU</span>
            <div className="w-12 h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <div className="h-full bg-green-500 transition-all duration-500" style={{ width: `${systemStats.cpu}%` }}></div>
            </div>
            <span className="text-green-500 text-[10px] font-mono w-6">{systemStats.cpu}%</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-gray-500 text-[10px] uppercase font-bold">MEM</span>
            <div className="w-12 h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 transition-all duration-500" style={{ width: `${systemStats.mem}%` }}></div>
            </div>
            <span className="text-blue-500 text-[10px] font-mono w-6">{systemStats.mem}%</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-gray-500 text-[10px] uppercase font-bold">NET</span>
            <div className="w-12 h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <div className="h-full bg-purple-500 transition-all duration-500" style={{ width: `${systemStats.net}%` }}></div>
            </div>
            <span className="text-purple-500 text-[10px] font-mono w-6">{systemStats.net}%</span>
          </div>
        </div>

        <div className="group relative cursor-default">
          <span className="text-gray-400 font-mono text-sm">
            {formatDate(now)}
          </span>
          
          <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block z-50 pointer-events-none">
            <div id="timecode" className="bg-white border border-gray-300 shadow-xl p-3 rounded flex flex-col items-end min-w-max">
              <div id="timecode0" className="bg-white text-black font-mono font-bold text-2xl tracking-wider">
                {formatTimecode(elapsed)}
              </div>
              <div className="text-gray-600 font-mono text-xs mt-1 border-t border-gray-200 pt-1 w-full text-right">
                {formatDate(now)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
