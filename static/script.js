
const expressionDisplay = document.getElementById("expression");
const resultDisplay = document.getElementById("result");

let expression = "";
let justCalculated = false;

function updateDisplay() {
    expressionDisplay.textContent = expression || "0";
}

async function calculate() {
    if (!expression) return;

    try {
        resultDisplay.textContent = "Calculating...";

        const response = await fetch("/calculate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ expression })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.error || "Calculation failed");
        }

        const result = Number(data.result);

        resultDisplay.textContent = Number.isFinite(result)
            ? Number(result.toPrecision(12)).toString()
            : "Error";

        expression = resultDisplay.textContent;
        justCalculated = true;
        updateDisplay();

    } catch (error) {
        resultDisplay.textContent = error.message;
    }
}

function handleInput(value) {
    if (justCalculated && /[0-9.]/.test(value)) {
        expression = "";
    }

    justCalculated = false;

    if (/[0-9]/.test(value)) {
        expression += value;
    } else if (value === ".") {
        const currentNumber = expression.split(/[+\-*/%]/).pop();

        if (!currentNumber.includes(".")) {
            expression += currentNumber ? "." : "0.";
        }
    } else if (["+", "-", "*", "/", "%"].includes(value)) {
        if (!expression && value !== "-") return;

        if (/[+\-*/%]$/.test(expression)) {
            expression = expression.slice(0, -1);
        }

        expression += value;
    }

    updateDisplay();
}

document.querySelector(".buttons").addEventListener("click", (event) => {
    const button = event.target.closest("button");

    if (!button) return;

    const action = button.dataset.action;
    const value = button.dataset.value;

    if (action === "clear") {
        expression = "";
        resultDisplay.textContent = "Ready";
        justCalculated = false;
        updateDisplay();
    }

    else if (action === "delete") {
        expression = expression.slice(0, -1);
        justCalculated = false;
        updateDisplay();
    }

    else if (action === "percent") {
        const match = expression.match(/(\d*\.?\d+)$/);

        if (match) {
            const number = match[0];
            expression = expression.slice(0, -number.length)
                + "(" + number + "/100)";
            updateDisplay();
        }
    }

    else if (action === "calculate") {
        calculate();
    }

    else if (value !== undefined) {
        handleInput(value);
    }
});

// Keyboard support
document.addEventListener("keydown", (event) => {
    if (/^[0-9.]$/.test(event.key)) {
        handleInput(event.key);
    } else if (["+", "-", "*", "/", "%"].includes(event.key)) {
        handleInput(event.key);
    } else if (event.key === "Enter" || event.key === "=") {
        event.preventDefault();
        calculate();
    } else if (event.key === "Backspace") {
        expression = expression.slice(0, -1);
        updateDisplay();
    } else if (event.key === "Escape") {
        expression = "";
        resultDisplay.textContent = "Ready";
        updateDisplay();
    }
});

updateDisplay();
