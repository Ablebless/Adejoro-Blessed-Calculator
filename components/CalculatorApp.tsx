import React, { useCallback, useState } from "react";
import {
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  Vibration,
  View,
  ViewStyle,
} from "react-native";

// ─── Types ────────────────────────────────────────────────────────────────────

type ButtonType = "digit" | "operator" | "equals" | "function";
type Operator = "+" | "−" | "×" | "÷";

interface CalcButton {
  label: string;
  type: ButtonType;
  wide?: boolean;
}

type CalcResult = number | "Error";

// ─── Button Configuration ────────────────────────────────────────────────────

const BUTTONS: CalcButton[][] = [
  [
    { label: "AC", type: "function" },
    { label: "+/-", type: "function" },
    { label: "%", type: "function" },
    { label: "÷", type: "operator" },
  ],
  [
    { label: "7", type: "digit" },
    { label: "8", type: "digit" },
    { label: "9", type: "digit" },
    { label: "×", type: "operator" },
  ],
  [
    { label: "4", type: "digit" },
    { label: "5", type: "digit" },
    { label: "6", type: "digit" },
    { label: "−", type: "operator" },
  ],
  [
    { label: "1", type: "digit" },
    { label: "2", type: "digit" },
    { label: "3", type: "digit" },
    { label: "+", type: "operator" },
  ],
  [
    { label: "0", type: "digit", wide: true },
    { label: ".", type: "digit" },
    { label: "=", type: "equals" },
  ],
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

const formatDisplay = (value: string): string => {
  if (value === "Error" || value.includes("e")) return value;

  const [integer, decimal] = value.split(".");
  const formatted = Number(integer).toLocaleString("en-US");

  if (value.length > 12) {
    return parseFloat(value).toPrecision(6);
  }

  return decimal !== undefined ? `${formatted}.${decimal}` : formatted;
};

const calcFontSize = (text: string): number => {
  const len = text.replace(/,/g, "").length;
  if (len <= 6) return 72;
  if (len <= 9) return 52;
  if (len <= 12) return 38;
  return 28;
};

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Calculator(): React.JSX.Element {
  const [display, setDisplay] = useState<string>("0");
  const [expression, setExpression] = useState<string>("");
  const [operand, setOperand] = useState<string | null>(null);
  const [operator, setOperator] = useState<Operator | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState<boolean>(false);
  const [justEvaluated, setJustEvaluated] = useState<boolean>(false);

  const calculate = useCallback(
    (a: string, op: Operator, b: number): CalcResult => {
      const numA = parseFloat(a);
      switch (op) {
        case "+":
          return numA + b;
        case "−":
          return numA - b;
        case "×":
          return numA * b;
        case "÷":
          return b === 0 ? "Error" : numA / b;
      }
    },
    [],
  );

  const handleDigit = useCallback(
    (digit: string): void => {
      Vibration.vibrate(10);
      if (waitingForOperand || justEvaluated) {
        setDisplay(digit);
        setWaitingForOperand(false);
        setJustEvaluated(false);
      } else {
        setDisplay((prev) => {
          if (prev === "0" && digit !== ".") return digit;
          if (digit === "." && prev.includes(".")) return prev;
          if (prev.replace(/[^0-9.]/g, "").length >= 10) return prev;
          return prev + digit;
        });
      }
    },
    [waitingForOperand, justEvaluated],
  );

  const handleOperator = useCallback(
    (op: string): void => {
      Vibration.vibrate(10);
      const typedOp = op as Operator;
      const current = parseFloat(display);

      if (operator && !waitingForOperand && !justEvaluated) {
        const result = calculate(operand!, operator, current);
        const resultStr = result === "Error" ? "Error" : String(result);
        setDisplay(resultStr);
        setOperand(resultStr);
        setExpression(`${resultStr} ${typedOp}`);
      } else {
        setOperand(display);
        setExpression(`${display} ${typedOp}`);
      }

      setOperator(typedOp);
      setWaitingForOperand(true);
      setJustEvaluated(false);
    },
    [display, operator, operand, waitingForOperand, justEvaluated, calculate],
  );

  const handleEquals = useCallback((): void => {
    Vibration.vibrate(15);
    if (!operator || operand === null) return;

    const current = parseFloat(display);
    const result = calculate(operand, operator, current);
    const resultStr = result === "Error" ? "Error" : String(result);

    setExpression(`${operand} ${operator} ${display} =`);
    setDisplay(resultStr);
    setOperand(null);
    setOperator(null);
    setWaitingForOperand(false);
    setJustEvaluated(true);
  }, [display, operator, operand, calculate]);

  const handleFunction = useCallback((fn: string): void => {
    Vibration.vibrate(10);
    if (fn === "AC") {
      setDisplay("0");
      setExpression("");
      setOperand(null);
      setOperator(null);
      setWaitingForOperand(false);
      setJustEvaluated(false);
    } else if (fn === "+/-") {
      setDisplay((prev) =>
        prev.startsWith("-") ? prev.slice(1) : prev === "0" ? "0" : "-" + prev,
      );
    } else if (fn === "%") {
      setDisplay((prev) => String(parseFloat(prev) / 100));
    }
  }, []);

  const handlePress = useCallback(
    (btn: CalcButton): void => {
      if (btn.type === "digit") handleDigit(btn.label);
      else if (btn.type === "operator") handleOperator(btn.label);
      else if (btn.type === "equals") handleEquals();
      else if (btn.type === "function") handleFunction(btn.label);
    },
    [handleDigit, handleOperator, handleEquals, handleFunction],
  );

  const getButtonStyle = (btn: CalcButton, isActive: boolean): ViewStyle => {
    if (btn.type === "operator") {
      return isActive ? styles.btnOperatorActive : styles.btnOperator;
    }
    if (btn.type === "equals") return styles.btnEquals;
    if (btn.type === "function") return styles.btnFunction;
    return styles.btnDigit;
  };

  const getTextStyle = (btn: CalcButton, isActive: boolean): TextStyle => {
    if (btn.type === "operator" && isActive) return styles.txtOperatorActive;
    if (btn.type === "operator") return styles.txtOperator;
    if (btn.type === "function") return styles.txtFunction;
    return styles.txtDefault;
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />

      {/* ── Display ─────────────────────────────────────────── */}
      <View style={styles.displayArea}>
        <Text style={styles.expressionText} numberOfLines={1}>
          {expression}
        </Text>
        <Text
          style={[styles.displayText, { fontSize: calcFontSize(display) }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.4}
        >
          {formatDisplay(display)}
        </Text>
      </View>

      {/* ── Divider ─────────────────────────────────────────── */}
      <View style={styles.divider} />

      {/* ── Buttons ─────────────────────────────────────────── */}
      <View style={styles.buttonGrid}>
        {BUTTONS.map((row, ri) => (
          <View key={ri} style={styles.row}>
            {row.map((btn) => {
              const isActive = operator === btn.label && waitingForOperand;
              return (
                <TouchableOpacity
                  key={btn.label}
                  activeOpacity={0.7}
                  onPress={() => handlePress(btn)}
                  style={[
                    styles.btn,
                    btn.wide && styles.btnWide,
                    getButtonStyle(btn, isActive),
                  ]}
                >
                  <Text style={[styles.btnText, getTextStyle(btn, isActive)]}>
                    {btn.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </View>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const ORANGE = "#ff0a0a";
const GAP = 12;
const BTN_RADIUS = 18;

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#1a1a1a",
    justifyContent: "flex-end",
  },

  // ── Display
  displayArea: {
    paddingHorizontal: 28,
    paddingTop: 32,
    paddingBottom: 20,
    alignItems: "flex-end",
  },
  expressionText: {
    color: "#888",
    fontSize: 18,
    fontWeight: "400",
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  displayText: {
    color: "#FFFFFF",
    fontWeight: "200",
    letterSpacing: -2,
    lineHeight: undefined,
  },

  divider: {
    height: 1,
    backgroundColor: "#2e2e2e",
    marginHorizontal: 20,
    marginBottom: 16,
  },

  // ── Grid
  buttonGrid: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: GAP,
  },
  row: {
    flexDirection: "row",
    gap: GAP,
  },

  // ── Button base
  btn: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: BTN_RADIUS,
    alignItems: "center",
    justifyContent: "center",
  },
  btnWide: {
    flex: 2,
    aspectRatio: undefined,
    paddingLeft: 30,
    alignItems: "flex-start",
  },

  // ── Button variants
  btnDigit: {
    backgroundColor: "#2e2e2e",
  },
  btnFunction: {
    backgroundColor: "#FFFFFF",
  },
  btnOperator: {
    backgroundColor: ORANGE,
  },
  btnOperatorActive: {
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: ORANGE,
  },
  btnEquals: {
    backgroundColor: ORANGE,
  },

  // ── Button text
  btnText: {
    fontSize: 28,
    fontWeight: "500",
  },
  txtDefault: {
    color: "#FFFFFF",
  },
  txtFunction: {
    color: "#000000",
    fontWeight: "600",
  },
  txtOperator: {
    color: "#FFFFFF",
    fontSize: 32,
  },
  txtOperatorActive: {
    color: ORANGE,
    fontSize: 32,
  },
});
