
from flask import Flask, render_template, request, jsonify
import ast
import operator
import math

app = Flask(__name__)

# Only allow basic mathematical operations
OPERATORS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.Mod: operator.mod,
    ast.UAdd: operator.pos,
    ast.USub: operator.neg,
}

def safe_calculate(expression):
    if not isinstance(expression, str) or len(expression) > 200:
        raise ValueError("Invalid expression")

    tree = ast.parse(expression, mode="eval")

    def calculate(node):
        if isinstance(node, ast.Expression):
            return calculate(node.body)

        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            return node.value

        if isinstance(node, ast.BinOp) and type(node.op) in OPERATORS:
            left = calculate(node.left)
            right = calculate(node.right)

            if isinstance(node.op, ast.Div) and right == 0:
                raise ValueError("Cannot divide by zero")

            result = OPERATORS[type(node.op)](left, right)

            if not math.isfinite(result):
                raise ValueError("Result is too large")

            return result

        if isinstance(node, ast.UnaryOp) and type(node.op) in OPERATORS:
            return OPERATORS[type(node.op)](calculate(node.operand))

        raise ValueError("Invalid mathematical expression")

    return calculate(tree)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/calculate", methods=["POST"])
def calculate():
    try:
        data = request.get_json(silent=True) or {}
        expression = data.get("expression", "")

        result = safe_calculate(expression)

        return jsonify({
            "success": True,
            "result": result
        })

    except ZeroDivisionError:
        return jsonify({
            "success": False,
            "error": "Cannot divide by zero"
        }), 400

    except (ValueError, SyntaxError, TypeError, OverflowError):
        return jsonify({
            "success": False,
            "error": "Invalid calculation"
        }), 400


if __name__ == "__main__":
    app.run(debug=True)
