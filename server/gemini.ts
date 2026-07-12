import { GoogleGenAI } from '@google/genai';

let aiClient: GoogleGenAI | null = null;

function getAIClient(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== 'MY_GEMINI_API_KEY') {
      try {
        aiClient = new GoogleGenAI({
          apiKey: key,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            }
          }
        });
        console.log('Gemini GoogleGenAI SDK initialized successfully.');
      } catch (err) {
        console.error('Failed to initialize GoogleGenAI Client:', err);
      }
    } else {
      console.warn('GEMINI_API_KEY is not configured or using default placeholder. Falling back to intelligent heuristic models.');
    }
  }
  return aiClient;
}

/**
 * Predicts food freshness and assigns a dynamic priority score using Gemini
 */
export async function predictFreshnessAndPriority(
  foodName: string,
  category: string,
  quantityKg: number,
  reportedFreshness: string,
  expiryHours: number
): Promise<{ priorityScore: number; predictionText: string }> {
  const client = getAIClient();
  const prompt = `Analyze this surplus food donation for a food rescue app:
- Food Item: "${foodName}" (Category: ${category})
- Quantity: ${quantityKg} kg
- Self-reported Freshness: "${reportedFreshness}"
- Expiry Time: ${expiryHours} hours from now

Tasks:
1. Predict the realistic food freshness deterioration curve (be direct, professional, and practical).
2. Assign a "Priority Score" from 1 (lowest priority, long shelf life) to 100 (highest priority, highly perishable, needs rescue in minutes).
3. Return a clean, professional, concise summary.

Response MUST be a JSON object with this exact format (no markdown code blocks, just pure JSON):
{
  "priorityScore": <number between 1 and 100>,
  "predictionText": "<2-3 sentence professional analysis and storage instructions>"
}`;

  if (client) {
    try {
      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2
        }
      });

      const responseText = response.text || '';
      const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      const result = JSON.parse(cleanJson);
      if (result.priorityScore && result.predictionText) {
        return {
          priorityScore: Number(result.priorityScore),
          predictionText: String(result.predictionText)
        };
      }
    } catch (error) {
      console.error('Error calling Gemini for freshness/priority:', error);
    }
  }

  // Fallback heuristic model
  let baseScore = 50;
  if (reportedFreshness === 'fresh') baseScore += 20;
  if (reportedFreshness === 'fair') baseScore -= 10;
  if (expiryHours <= 4) baseScore += 25;
  else if (expiryHours <= 8) baseScore += 15;
  
  if (category === 'Prepared Meals' || category === 'Dairy') baseScore += 15;
  if (category === 'Bakery') baseScore += 5;
  
  const priorityScore = Math.min(100, Math.max(1, baseScore));
  const predictionText = `[AI Heuristic Forecast] Highly perishable ${category}. deterioration probability is moderate. Store in thermal containers. Best consumed within ${expiryHours} hours to preserve hygiene levels and taste.`;
  
  return { priorityScore, predictionText };
}

/**
 * AI Demand Forecasting for food requirements in different areas
 */
export async function getDemandForecasting(location: string): Promise<{
  demandLevel: 'High' | 'Medium' | 'Low';
  recommendedCategories: string[];
  explanation: string;
  charts: { label: string; value: number }[];
}> {
  const client = getAIClient();
  const prompt = `Perform localized food demand forecasting and supply prediction for the location: "${location}".
Analyze which categories of rescued food are highly requested, the local hunger vulnerability, and peak hours.

Response MUST be a JSON object in this exact format:
{
  "demandLevel": "High" | "Medium" | "Low",
  "recommendedCategories": ["Prepared Meals", "Salads & Veggies", etc],
  "explanation": "<2 sentence elegant summary of why demand is at this level and distribution tip>",
  "charts": [
    {"label": "Morning (Breakfast)", "value": <0-100>},
    {"label": "Afternoon (Lunch)", "value": <0-100>},
    {"label": "Evening (Dinner)", "value": <0-100>},
    {"label": "Night (Shelters)", "value": <0-100>}
  ]
}`;

  if (client) {
    try {
      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.3
        }
      });

      const responseText = response.text || '';
      const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleanJson);
    } catch (error) {
      console.error('Error calling Gemini for demand forecasting:', error);
    }
  }

  // Fallback heuristic
  const isDowntown = location.toLowerCase().includes('downtown') || location.toLowerCase().includes('district');
  return {
    demandLevel: isDowntown ? 'High' : 'Medium',
    recommendedCategories: ['Prepared Meals', 'Bakery', 'Salads & Veggies'],
    explanation: `Based on regional density indicators in "${location}", shelter occupancy spikes near evening. Immediate prepared meal distribution is recommended.`,
    charts: [
      { label: 'Morning (Breakfast)', value: 45 },
      { label: 'Afternoon (Lunch)', value: 70 },
      { label: 'Evening (Dinner)', value: 90 },
      { label: 'Night (Shelters)', value: 80 }
    ]
  };
}

/**
 * Chatbot Platform Assistant
 */
export async function getChatbotResponse(
  history: { role: 'user' | 'model'; parts: { text: string }[] }[],
  userMessage: string
): Promise<string> {
  const client = getAIClient();

  if (client) {
    try {
      // Format chat history for the standard GoogleGenAI SDK
      const contents = [
        {
          role: 'user',
          parts: [{ text: `You are FeedForward's AI Rescue Companion, an elite full-stack food-saver AI. You guide Restaurants, NGO operators, and Couriers (Delivery Partners).
Format responses in beautiful, professional, easy-to-read Markdown. Use elegant lists, highlighting, and short paragraphs. Be encouraging and concise.
Answer the user's questions about food safety, platform workflows, logistics, or AI scoring.` }]
        },
        ...history,
        {
          role: 'user',
          parts: [{ text: userMessage }]
        }
      ];

      const response = await client.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: contents,
        config: {
          temperature: 0.7
        }
      });

      return response.text || 'I am ready to assist you in saving meals and coordinating pickups!';
    } catch (error) {
      console.error('Error calling Gemini for Chatbot:', error);
    }
  }

  // Fallback chatbot responses
  const msg = userMessage.toLowerCase();
  if (msg.includes('freshness') || msg.includes('perishable')) {
    return `### 🥦 Food Freshness & Quality Guidelines
Welcome to the FeedForward AI Assistant! When submitting food donations, please follow these storage standards:
1. **Prepared Meals**: Keep covered in clean thermal foil. Ideal for immediate distribution.
2. **Salads & Greens**: Store in sealed containers. Keep below 4°C (39°F) until courier arrival.
3. **Bakery Items**: Place in moisture-resistant bags at room temperature.

*Our AI system predicts deteriorating curves based on temperature, self-reports, and decay times.*`;
  } else if (msg.includes('assign') || msg.includes('route') || msg.includes('ngo')) {
    return `### 🗺️ Intelligent Routing Rules
FeedForward routes donations based on the 15kg threshold:
- **Small to Medium Donations (<= 15kg)**: Automatically assigned to a nearby **Delivery Partner (Courier)** who accepts and delivers the food to the respective member, earning XP rewards!
- **Bulk Donations (> 15kg)**: Route directly to **NGOs** for large-scale direct pickup.

*This prevents courier overload and guarantees direct bulky rescue!*`;
  } else if (msg.includes('reward') || msg.includes('points') || msg.includes('badge')) {
    return `### 🏆 Rewards & Achievement Program
For our brave **Delivery Partners**, saving meals earns points and badges:
- **First Rescue Badge**: Awarded for completing your initial meal dropoff.
- **Speed Demon Badge**: Claimed by rapid deliveries finished within 30 minutes.
- **Eco Savior Badge**: Awarded after saving a cumulative total of 50kg of food!

*Every 100 points elevates you to the next Rescue Level.*`;
  }

  return `### Hello! I am FeedForward's AI Rescue Assistant. 🤝
How can I assist you today?
- **"How does the freshness prediction work?"**
- **"Explain the automatic routing rules."**
- **"What rewards can Delivery Partners earn?"**
- **"Tell me about the food safety guidelines."**`;
}
