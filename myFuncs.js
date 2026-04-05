// BMI calculation helper
export function calcBMI(weight, height) {
  const h = height / 100;
  const bmi = weight / (h * h);
  let category, color, advice;

  if (bmi < 18.5) {
    category = "Underweight";
    color = "#3b82f6";
    advice =
      "Consider increasing caloric intake with nutrient-dense foods and consult a nutritionist.";
  } else if (bmi < 25) {
    category = "Normal weight";
    color = "#22c55e";
    advice =
      "Excellent! Maintain your current lifestyle with balanced diet and regular physical activity.";
  } else if (bmi < 30) {
    category = "Overweight";
    color = "#f59e0b";
    advice =
      "Moderate adjustments to diet and increased physical activity are recommended.";
  } else {
    category = "Obese";
    color = "#ef4444";
    advice =
      "Please consult a healthcare professional for a personalised weight management plan.";
  }

  return { bmi: bmi.toFixed(2), category, color, advice };
}
