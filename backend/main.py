from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Literal
import uvicorn

app = FastAPI(title="Need vs Want Scorer API", version="1.0.0")

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],  # Next.js dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class PurchaseRequest(BaseModel):
    age: int
    monthly_income: int
    monthly_liabilities: int
    savings_goal: int = 0
    item_name: str
    item_price: int

class PurchaseResponse(BaseModel):
    category: Literal["Need", "Want", "Luxury"]
    score: int
    recommendation: str

def categorize_item(item_name: str) -> str:
    """Categorize item as Need, Want, or Luxury based on name"""
    item_lower = item_name.lower()
    
    # Need categories
    need_keywords = ["food", "rent", "medicine", "transport", "groceries", "utilities", "health", "education"]
    if any(keyword in item_lower for keyword in need_keywords):
        return "Need"
    
    # Luxury categories
    luxury_keywords = ["luxury", "premium", "designer", "brand", "iphone", "macbook", "rolex", "gucci", "louis vuitton"]
    if any(keyword in item_lower for keyword in luxury_keywords):
        return "Luxury"
    
    # Default to Want
    return "Want"

def calculate_score(
    monthly_income: int,
    monthly_liabilities: int,
    item_price: int,
    savings_goal: int,
    category: str
) -> int:
    """Calculate buy score based on financial metrics"""
    disposable_income = monthly_income - monthly_liabilities
    
    if disposable_income <= 0:
        return 0
    
    item_cost_ratio = item_price / disposable_income
    
    # Base score
    score = 50
    
    # Cost ratio adjustments
    if item_cost_ratio < 0.1:
        score += 40
    elif item_cost_ratio < 0.3:
        score += 20
    elif item_cost_ratio > 0.5:
        score -= 30
    elif item_cost_ratio > 0.8:
        score -= 50
    
    # Category adjustments
    if category == "Need":
        score += 20
    elif category == "Luxury":
        score -= 20
    
    # Savings goal impact
    if savings_goal > 0 and item_price > savings_goal * 0.1:
        score -= 20
    
    # Age factor (younger people might be more flexible)
    # This is a simple heuristic - in reality, you'd want more sophisticated logic
    
    return max(0, min(100, score))

def generate_recommendation(
    category: str,
    score: int,
    item_cost_ratio: float,
    item_name: str
) -> str:
    """Generate personalized recommendation"""
    percentage = (item_cost_ratio * 100)
    
    if score < 40:
        return f"This {item_name} is {percentage:.1f}% of your disposable income. This is a {category}, and it's not advisable to buy right now given your financial situation. Consider waiting or finding a more affordable alternative."
    elif score < 70:
        return f"This {item_name} is {percentage:.1f}% of your disposable income. This is a {category}, but you should reconsider the timing of this purchase. Maybe wait for a sale or save up more first."
    else:
        return f"This {item_name} is {percentage:.1f}% of your disposable income. This is a {category}, and it's okay to buy based on your current financial situation. Enjoy your purchase!"

@app.get("/")
async def root():
    return {"message": "Need vs Want Scorer API is running!"}

@app.post("/evaluate", response_model=PurchaseResponse)
async def evaluate_purchase(request: PurchaseRequest):
    """Evaluate a purchase decision"""
    try:
        # Validate inputs
        if request.monthly_income <= 0:
            raise HTTPException(status_code=400, detail="Monthly income must be positive")
        
        if request.monthly_liabilities < 0:
            raise HTTPException(status_code=400, detail="Monthly liabilities cannot be negative")
        
        if request.item_price <= 0:
            raise HTTPException(status_code=400, detail="Item price must be positive")
        
        if request.monthly_liabilities >= request.monthly_income:
            raise HTTPException(status_code=400, detail="Monthly liabilities cannot exceed monthly income")
        
        # Calculate disposable income
        disposable_income = request.monthly_income - request.monthly_liabilities
        item_cost_ratio = request.item_price / disposable_income
        
        # Categorize item
        category = categorize_item(request.item_name)
        
        # Calculate score
        score = calculate_score(
            request.monthly_income,
            request.monthly_liabilities,
            request.item_price,
            request.savings_goal,
            category
        )
        
        # Generate recommendation
        recommendation = generate_recommendation(
            category,
            score,
            item_cost_ratio,
            request.item_name
        )
        
        return PurchaseResponse(
            category=category,
            score=score,
            recommendation=recommendation
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing request: {str(e)}")

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
