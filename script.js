// ===================================
// SPEED OF REACTION SIMULATION
// CaCO₃(s) + 2HCl(aq) → CaCl₂(aq) + CO₂(g) + H₂O(l)
// ===================================

// Global state management
const state = {
    concentration: 1.0,        // Current [HCl] in mol dm⁻³
    isRunning: false,          // Is reaction currently running
    startTime: 0,              // Timestamp when reaction started
    currentTime: 0,            // Current elapsed time in seconds
    co2Volume: 0,              // Current CO₂ volume in cm³
    targetVolume: 50.0,        // Target CO₂ volume in cm³
    trialNumber: 0,            // Counter for trials
    animationId: null,         // RequestAnimationFrame ID
    reactionData: [],          // Array to store time-volume data points
    allTrials: [],             // Array to store all completed trials
    actionLog: [],             // Array to store user actions for analytics
    sessionStartTime: Date.now() // Session start for relative timestamps
};

// Color palette for multiple trial curves
const trialColors = [
    '#e91e63', '#9c27b0', '#3f51b5', '#2196f3', 
    '#00bcd4', '#009688', '#4caf50', '#ff9800', '#ff5722'
];

// ===================================
// INITIALIZATION
// ===================================
document.addEventListener('DOMContentLoaded', () => {
    initializeElements();
    setupEventListeners();
    initializeGraph();
    logAction('🚀 Simulation started', 'Session initialized');
    
    // Detect if in iframe or standalone
    if (window.self !== window.top) {
        document.documentElement.removeAttribute('data-iframe');
    } else {
        document.documentElement.setAttribute('data-iframe', 'false');
    }
});

// Cache DOM elements for performance
const elements = {};

function initializeElements() {
    elements.hclSlider = document.getElementById('hcl-slider');
    elements.hclValue = document.getElementById('hcl-value');
    elements.startBtn = document.getElementById('start-btn');
    elements.resetBtn = document.getElementById('reset-btn');
    elements.runAgainBtn = document.getElementById('run-again-btn');
    elements.timerDisplay = document.getElementById('timer-display');
    elements.co2Display = document.getElementById('co2-display');
    elements.targetIndicator = document.getElementById('target-indicator');
    elements.finalTime = document.getElementById('final-time');
    elements.resultsTbody = document.getElementById('results-tbody');
    elements.graphCanvas = document.getElementById('graph-canvas');
    elements.graphLegend = document.getElementById('graph-legend');
    elements.actionLog = document.getElementById('action-log');
    elements.bubblesGroup = document.getElementById('bubbles-group');
    elements.syringePlunger = document.getElementById('syringe-plunger');
    elements.toggleInstructions = document.getElementById('toggle-instructions');
    elements.instructionsContent = document.getElementById('instructions-content');
    elements.toggleAnalytics = document.getElementById('toggle-analytics');
    elements.analyticsContent = document.getElementById('analytics-content');
    elements.clearLogBtn = document.getElementById('clear-log-btn');
    elements.exportCsvBtn = document.getElementById('export-csv-btn');
    elements.clearResultsBtn = document.getElementById('clear-results-btn');
    
    // Setup canvas context
    elements.ctx = elements.graphCanvas.getContext('2d');
    resizeCanvas();
}

// ===================================
// EVENT LISTENERS
// ===================================
function setupEventListeners() {
    // Slider control
    elements.hclSlider.addEventListener('input', handleSliderChange);
    elements.hclSlider.addEventListener('touchmove', handleSliderChange); // Touch support
    
    // Action buttons
    elements.startBtn.addEventListener('click', startReaction);
    elements.resetBtn.addEventListener('click', resetSimulation);
    elements.runAgainBtn.addEventListener('click', runAgain);
    
    // Collapsible panels
    elements.toggleInstructions.addEventListener('click', toggleInstructions);
    elements.toggleAnalytics.addEventListener('click', toggleAnalytics);
    
    // Utility buttons
    elements.clearLogBtn.addEventListener('click', clearActionLog);
    elements.exportCsvBtn.addEventListener('click', exportResultsCSV);
    elements.clearResultsBtn.addEventListener('click', clearResults);
    
    // Window resize for responsive canvas
    window.addEventListener('resize', resizeCanvas);
}

// ===================================
// SLIDER CONTROL
// ===================================
function handleSliderChange(e) {
    state.concentration = parseFloat(e.target.value);
    elements.hclValue.textContent = `${state.concentration.toFixed(1)} mol dm⁻³`;
    
    logAction('🎚️ Slider adjusted', `[HCl] = ${state.concentration.toFixed(1)} mol dm⁻³`);
}

// ===================================
// REACTION CONTROL FUNCTIONS
// ===================================
function startReaction() {
    if (state.isRunning) return;
    
    // Initialize reaction state
    state.isRunning = true;
    state.startTime = performance.now();
    state.currentTime = 0;
    state.co2Volume = 0;
    state.reactionData = [];
    state.trialNumber++;
    
    // Update UI
    elements.startBtn.disabled = true;
    elements.hclSlider.disabled = true;
    elements.runAgainBtn.disabled = true;
    elements.targetIndicator.classList.add('hidden');
    elements.bubblesGroup.setAttribute('opacity', '1');
    
    logAction('▶️ Reaction started', `Trial #${state.trialNumber}, [HCl] = ${state.concentration.toFixed(1)} mol dm⁻³`);
    
    // Start animation loop
    animateReaction();
}

function stopReaction() {
    state.isRunning = false;
    
    if (state.animationId) {
        cancelAnimationFrame(state.animationId);
        state.animationId = null;
    }
    
    // Update UI
    elements.startBtn.disabled = false;
    elements.hclSlider.disabled = false;
    elements.runAgainBtn.disabled = false;
    elements.bubblesGroup.setAttribute('opacity', '0');
    
    // Show target reached indicator
    elements.targetIndicator.classList.remove('hidden');
    elements.finalTime.textContent = state.currentTime.toFixed(1);
    
    // Store trial data
    const trialData = {
        trialNumber: state.trialNumber,
        concentration: state.concentration,
        timeToTarget: state.currentTime,
        dataPoints: [...state.reactionData],
        color: trialColors[(state.trialNumber - 1) % trialColors.length]
    };
    
    state.allTrials.push(trialData);
    
    // Add to results table
    addResultToTable(trialData);
    
    // Update graph with all trials
    drawGraph();
    
    logAction('⏹️ Reaction completed', `Time to 50.0 cm³: ${state.currentTime.toFixed(1)} s`);
}

function resetSimulation() {
    // Stop any running reaction
    if (state.isRunning) {
        state.isRunning = false;
        if (state.animationId) {
            cancelAnimationFrame(state.animationId);
            state.animationId = null;
        }
    }
    
    // Reset state (but keep trial history)
    state.currentTime = 0;
    state.co2Volume = 0;
    state.reactionData = [];
    
    // Reset UI
    elements.timerDisplay.textContent = '0.0 s';
    elements.co2Display.textContent = '0.0 cm³';
    elements.targetIndicator.classList.add('hidden');
    elements.startBtn.disabled = false;
    elements.hclSlider.disabled = false;
    elements.runAgainBtn.disabled = false;
    elements.bubblesGroup.setAttribute('opacity', '0');
    elements.syringePlunger.setAttribute('x', '217');
    
    logAction('↻ Reset', 'Current trial reset');
}

function runAgain() {
    resetSimulation();
    setTimeout(() => startReaction(), 100);
    logAction('⟳ Run again', `Repeating with [HCl] = ${state.concentration.toFixed(1)} mol dm⁻³`);
}

// ===================================
// REACTION ANIMATION & PHYSICS
// ===================================
function animateReaction() {
    if (!state.isRunning) return;
    
    // Calculate elapsed time
    const elapsed = (performance.now() - state.startTime) / 1000; // Convert to seconds
    state.currentTime = elapsed;
    
    // Calculate CO₂ volume using reaction kinetics model
    // Rate ∝ [HCl] × surface area
    // Using exponential approach: V(t) = Vmax × (1 - e^(-k×t))
    // where k depends on concentration
    
    const Vmax = 80; // Maximum possible CO₂ volume (excess CaCO₃)
    const k = state.concentration * 0.15; // Rate constant proportional to [HCl]
    
    state.co2Volume = Vmax * (1 - Math.exp(-k * elapsed));
    
    // Store data point for graphing
    state.reactionData.push({
        time: elapsed,
        volume: state.co2Volume
    });
    
    // Update displays
    elements.timerDisplay.textContent = `${elapsed.toFixed(1)} s`;
    elements.co2Display.textContent = `${state.co2Volume.toFixed(1)} cm³`;
    
    // Update syringe plunger position (visual feedback)
    const plungerX = 217 + (state.co2Volume / 100) * 66; // Scale to syringe width
    elements.syringePlunger.setAttribute('x', Math.min(plungerX, 280));
    
    // Update graph in real-time
    drawGraph();
    
    // Check if target reached
    if (state.co2Volume >= state.targetVolume) {
        stopReaction();
        return;
    }
    
    // Continue animation
    state.animationId = requestAnimationFrame(animateReaction);
}

// ===================================
// GRAPH RENDERING
// ===================================
function resizeCanvas() {
    const container = elements.graphCanvas.parentElement;
    const rect = container.getBoundingClientRect();
    
    // Set canvas size accounting for padding
    elements.graphCanvas.width = rect.width - 24;
    elements.graphCanvas.height = Math.max(rect.height - 50, 180);
    
    // Redraw graph after resize
    if (state.allTrials.length > 0 || state.reactionData.length > 0) {
        drawGraph();
    }
}

function initializeGraph() {
    drawGraph();
}

function drawGraph() {
    const ctx = elements.ctx;
    const canvas = elements.graphCanvas;
    const width = canvas.width;
    const height = canvas.height;
    
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Define margins and plot area
    const margin = { top: 20, right: 20, bottom: 40, left: 50 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    
    // Determine axis ranges
    let maxTime = 60; // Default 60 seconds
    let maxVolume = 80; // Default 80 cm³
    
    // Adjust based on data
    if (state.allTrials.length > 0) {
        const allTimes = state.allTrials.flatMap(trial => 
            trial.dataPoints.map(p => p.time)
        );
        maxTime = Math.max(maxTime, ...allTimes) * 1.1;
    }
    
    if (state.reactionData.length > 0) {
        const currentMaxTime = Math.max(...state.reactionData.map(p => p.time));
        maxTime = Math.max(maxTime, currentMaxTime * 1.1);
    }
    
    // Draw axes
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, height - margin.bottom);
    ctx.lineTo(width - margin.right, height - margin.bottom);
    ctx.stroke();
    
    // Draw grid lines
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    
    // Vertical grid lines (time)
    const timeStep = maxTime > 100 ? 20 : 10;
    for (let t = 0; t <= maxTime; t += timeStep) {
        const x = margin.left + (t / maxTime) * plotWidth;
        ctx.beginPath();
        ctx.moveTo(x, margin.top);
        ctx.lineTo(x, height - margin.bottom);
        ctx.stroke();
    }
    
    // Horizontal grid lines (volume)
    const volumeStep = 10;
    for (let v = 0; v <= maxVolume; v += volumeStep) {
        const y = height - margin.bottom - (v / maxVolume) * plotHeight;
        ctx.beginPath();
        ctx.moveTo(margin.left, y);
        ctx.lineTo(width - margin.right, y);
        ctx.stroke();
    }
    
    // Draw axis labels
    ctx.fillStyle = '#333';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    
    // X-axis label
    ctx.fillText('Time (s)', width / 2, height - 5);
    
    // Y-axis label (rotated)
    ctx.save();
    ctx.translate(15, height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Volume of CO₂ (cm³)', 0, 0);
    ctx.restore();
    
    // Draw tick labels
    ctx.font = '10px Arial';
    ctx.textAlign = 'center';
    
    // X-axis ticks
    for (let t = 0; t <= maxTime; t += timeStep) {
        const x = margin.left + (t / maxTime) * plotWidth;
        ctx.fillText(t.toFixed(0), x, height - margin.bottom + 15);
    }
    
    // Y-axis ticks
    ctx.textAlign = 'right';
    for (let v = 0; v <= maxVolume; v += volumeStep) {
        const y = height - margin.bottom - (v / maxVolume) * plotHeight;
        ctx.fillText(v.toFixed(0), margin.left - 5, y + 4);
    }
    
    // Draw target line (50 cm³)
    ctx.strokeStyle = '#4caf50';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    const targetY = height - margin.bottom - (state.targetVolume / maxVolume) * plotHeight;
    ctx.beginPath();
    ctx.moveTo(margin.left, targetY);
    ctx.lineTo(width - margin.right, targetY);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Draw target label
    ctx.fillStyle = '#4caf50';
    ctx.font = 'bold 11px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Target: 50.0 cm³', margin.left + 5, targetY - 5);
    
    // Plot completed trials
    state.allTrials.forEach((trial, index) => {
        plotCurve(ctx, trial.dataPoints, trial.color, maxTime, maxVolume, margin, plotWidth, plotHeight);
        
        // Mark the point where 50 cm³ was reached
        const targetPoint = trial.dataPoints.find(p => p.volume >= state.targetVolume);
        if (targetPoint) {
            const x = margin.left + (targetPoint.time / maxTime) * plotWidth;
            const y = height - margin.bottom - (targetPoint.volume / maxVolume) * plotHeight;
            
            ctx.fillStyle = trial.color;
            ctx.beginPath();
            ctx.arc(x, y, 5, 0, 2 * Math.PI);
            ctx.fill();
            
            // Label with time
            ctx.fillStyle = trial.color;
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(`${targetPoint.time.toFixed(1)}s`, x, y - 10);
        }
    });
    
    // Plot current reaction (if running)
    if (state.reactionData.length > 0 && state.isRunning) {
        plotCurve(ctx, state.reactionData, '#ff5722', maxTime, maxVolume, margin, plotWidth, plotHeight);
    }
    
    // Update legend
    updateLegend();
}

function plotCurve(ctx, dataPoints, color, maxTime, maxVolume, margin, plotWidth, plotHeight) {
    if (dataPoints.length === 0) return;
    
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    
    dataPoints.forEach((point, index) => {
        const x = margin.left + (point.time / maxTime) * plotWidth;
        const y = elements.graphCanvas.height - margin.bottom - (point.volume / maxVolume) * plotHeight;
        
        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });
    
    ctx.stroke();
}

function updateLegend() {
    elements.graphLegend.innerHTML = '';
    
    state.allTrials.forEach((trial, index) => {
        const legendItem = document.createElement('div');
        legendItem.className = 'legend-item';
        
        const colorBox = document.createElement('div');
        colorBox.className = 'legend-color';
        colorBox.style.backgroundColor = trial.color;
        
        const label = document.createElement('span');
        label.textContent = `Trial ${trial.trialNumber}: ${trial.concentration.toFixed(1)} M (${trial.timeToTarget.toFixed(1)}s)`;
        
        legendItem.appendChild(colorBox);
        legendItem.appendChild(label);
        elements.graphLegend.appendChild(legendItem);
    });
}

// ===================================
// RESULTS TABLE
// ===================================
function addResultToTable(trialData) {
    const row = document.createElement('tr');
    row.style.borderLeft = `4px solid ${trialData.color}`;
    
    row.innerHTML = `
        <td>${trialData.trialNumber}</td>
        <td>${trialData.concentration.toFixed(1)}</td>
        <td>${trialData.timeToTarget.toFixed(1)}</td>
    `;
    
    elements.resultsTbody.appendChild(row);
}

function clearResults() {
    if (!confirm('Clear all results and trials?')) return;
    
    state.allTrials = [];
    state.trialNumber = 0;
    elements.resultsTbody.innerHTML = '';
    elements.graphLegend.innerHTML = '';
    drawGraph();
    
    logAction('🗑️ Results cleared', 'All trials removed');
}

function exportResultsCSV() {
    if (state.allTrials.length === 0) {
        alert('No results to export!');
        return;
    }
    
    let csv = 'Trial #,[HCl] (mol dm⁻³),Time to 50.0 cm³ (s)\n';
    
    state.allTrials.forEach(trial => {
        csv += `${trial.trialNumber},${trial.concentration.toFixed(1)},${trial.timeToTarget.toFixed(1)}\n`;
    });
    
    // Create download link
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reaction_rate_results.csv';
    a.click();
    URL.revokeObjectURL(url);
    
    logAction('💾 Export CSV', `${state.allTrials.length} trials exported`);
}

// ===================================
// ANALYTICS & ACTION LOG
// ===================================
function logAction(action, details) {
    const timestamp = ((Date.now() - state.sessionStartTime) / 1000).toFixed(1);
    
    const logEntry = {
        time: timestamp,
        action: action,
        details: details
    };
    
    state.actionLog.push(logEntry);
    
    // Add to UI
    const logDiv = document.createElement('div');
    logDiv.className = 'log-entry';
    logDiv.innerHTML = `
        <span class="log-time">t=${timestamp}s</span> 
        <span class="log-action">${action}</span>: 
        <span class="log-value">${details}</span>
    `;
    
    elements.actionLog.appendChild(logDiv);
    
    // Auto-scroll to bottom
    elements.actionLog.scrollTop = elements.actionLog.scrollHeight;
}

function clearActionLog() {
    state.actionLog = [];
    elements.actionLog.innerHTML = '';
    logAction('🧹 Log cleared', 'Action log reset');
}

// ===================================
// COLLAPSIBLE PANELS
// ===================================
function toggleInstructions() {
    elements.instructionsContent.classList.toggle('collapsed');
    const isCollapsed = elements.instructionsContent.classList.contains('collapsed');
    elements.toggleInstructions.textContent = isCollapsed ? '📋 Instructions' : '📋 Hide Instructions';
    
    logAction('📋 Instructions', isCollapsed ? 'Collapsed' : 'Expanded');
}

function toggleAnalytics() {
    elements.analyticsContent.classList.toggle('collapsed');
    const isCollapsed = elements.analyticsContent.classList.contains('collapsed');
    elements.toggleAnalytics.textContent = isCollapsed ? '📊 Action Log' : '📊 Hide Log';
    
    logAction('📊 Analytics', isCollapsed ? 'Collapsed' : 'Expanded');
}

// ===================================
// UTILITY FUNCTIONS
// ===================================

// Detect touch support and add appropriate event listeners
function isTouchDevice() {
    return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
}

// Initialize touch support for slider if needed
if (isTouchDevice()) {
    elements.hclSlider.addEventListener('touchstart', (e) => {
        logAction('👆 Touch interaction', 'Slider touched');
    });
}

// ===================================
// END OF SCRIPT
// ===================================