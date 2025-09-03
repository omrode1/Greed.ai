'use client';

import { useState } from 'react';

interface FormData {
  age: number;
  monthlyIncome: number;
  monthlyLiabilities: number;
  savingsGoal: number;
  itemName: string;
  itemPrice: number;
}

interface ScoreResult {
  category: 'Need' | 'Want' | 'Luxury';
  score: number;
  recommendation: string;
}

export default function Home() {
  const [formData, setFormData] = useState<FormData>({
    age: 0,
    monthlyIncome: 0,
    monthlyLiabilities: 0,
    savingsGoal: 0,
    itemName: '',
    itemPrice: 0,
  });

  const [result, setResult] = useState<ScoreResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (field: keyof FormData, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const response = await fetch('http://localhost:8000/evaluate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          age: formData.age,
          monthly_income: formData.monthlyIncome,
          monthly_liabilities: formData.monthlyLiabilities,
          savings_goal: formData.savingsGoal,
          item_name: formData.itemName,
          item_price: formData.itemPrice,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      setResult(data);
    } catch (error) {
      console.error('Error calling API:', error);
      // Fallback to mock data if API is not available
      const disposableIncome = formData.monthlyIncome - formData.monthlyLiabilities;
      const itemCostRatio = formData.itemPrice / disposableIncome;
      
      // Simple categorization logic
      let category: 'Need' | 'Want' | 'Luxury' = 'Want';
      const itemLower = formData.itemName.toLowerCase();
      if (itemLower.includes('food') || itemLower.includes('rent') || itemLower.includes('medicine') || itemLower.includes('transport')) {
        category = 'Need';
      } else if (itemLower.includes('luxury') || itemLower.includes('premium') || itemLower.includes('designer')) {
        category = 'Luxury';
      }
      
      // Simple scoring logic
      let score = 50; // Base score
      
      if (itemCostRatio < 0.1) score += 40;
      else if (itemCostRatio < 0.3) score += 20;
      else if (itemCostRatio > 0.5) score -= 30;
      
      if (formData.savingsGoal > 0 && formData.itemPrice > formData.savingsGoal * 0.1) {
        score -= 20;
      }
      
      score = Math.max(0, Math.min(100, score));
      
      // Generate recommendation
      let recommendation = '';
      if (score < 40) {
        recommendation = `This item is ${(itemCostRatio * 100).toFixed(1)}% of your disposable income. This is a ${category}, and it's not advisable to buy right now given your financial situation.`;
      } else if (score < 70) {
        recommendation = `This item is ${(itemCostRatio * 100).toFixed(1)}% of your disposable income. This is a ${category}, but you should reconsider the timing of this purchase.`;
      } else {
        recommendation = `This item is ${(itemCostRatio * 100).toFixed(1)}% of your disposable income. This is a ${category}, and it's okay to buy based on your current financial situation.`;
      }
      
      setResult({
        category,
        score,
        recommendation
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Need vs Want Scorer
          </h1>
          <p className="text-lg text-gray-600">
            Get an AI-powered score to help you decide if you should buy that item
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Input Form */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold text-gray-800 mb-6">
              Your Financial Information
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Age
                </label>
                <input
                  type="number"
                  value={formData.age || ''}
                  onChange={(e) => handleInputChange('age', parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Monthly Income (₹)
                </label>
                <input
                  type="number"
                  value={formData.monthlyIncome || ''}
                  onChange={(e) => handleInputChange('monthlyIncome', parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Monthly Liabilities (₹)
                </label>
                <input
                  type="number"
                  value={formData.monthlyLiabilities || ''}
                  onChange={(e) => handleInputChange('monthlyLiabilities', parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Loans, EMIs, rent, etc."
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Savings Goal (₹) - Optional
                </label>
                <input
                  type="number"
                  value={formData.savingsGoal || ''}
                  onChange={(e) => handleInputChange('savingsGoal', parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Monthly savings target"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Item Name
                </label>
                <input
                  type="text"
                  value={formData.itemName}
                  onChange={(e) => handleInputChange('itemName', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., iPhone 15, Groceries, Rent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Item Price (₹)
                </label>
                <input
                  type="number"
                  value={formData.itemPrice || ''}
                  onChange={(e) => handleInputChange('itemPrice', parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {isLoading ? 'Evaluating...' : 'Evaluate Purchase'}
              </button>
            </form>
          </div>

          {/* Results */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-2xl font-semibold text-gray-800 mb-6">
              Purchase Evaluation
            </h2>
            
            {result ? (
              <div className="space-y-6">
                <div className="text-center">
                  <div className={`inline-block px-4 py-2 rounded-full text-sm font-medium ${
                    result.category === 'Need' ? 'bg-green-100 text-green-800' :
                    result.category === 'Want' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {result.category}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium text-gray-700">Buy Score</span>
                    <span className="text-sm font-medium text-gray-900">{result.score}/100</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full transition-all duration-500 ${
                        result.score < 40 ? 'bg-red-500' :
                        result.score < 70 ? 'bg-yellow-500' :
                        'bg-green-500'
                      }`}
                      style={{ width: `${result.score}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Not advisable</span>
                    <span>Reconsider</span>
                    <span>Okay to buy</span>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <h3 className="font-medium text-gray-800 mb-2">Recommendation</h3>
                  <p className="text-gray-700 text-sm leading-relaxed">
                    {result.recommendation}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center text-gray-500 py-12">
                <div className="text-6xl mb-4">🤔</div>
                <p>Fill in your information and click "Evaluate Purchase" to get your score</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
