document.addEventListener('DOMContentLoaded', function() {
    const profileForm = document.getElementById('profileForm');
    
    if (profileForm) {
        profileForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const profileData = {
                fullName: document.getElementById('fullName').value,
                occupation: document.getElementById('occupation').value,
                monthlyIncome: parseFloat(document.getElementById('monthlyIncome').value),
                monthlyExpenses: parseFloat(document.getElementById('monthlyExpenses').value),
                savingsGoal: parseFloat(document.getElementById('savingsGoal').value),
                targetPeriod: parseInt(document.getElementById('targetPeriod').value)
            };
            
            // Validate savings goal is achievable
            const monthlySavings = profileData.monthlyIncome - profileData.monthlyExpenses;
            if (monthlySavings <= 0) {
                showAlert('Your monthly expenses exceed your income. Please adjust your numbers.', 'error');
                return;
            }
            
            const monthsNeeded = profileData.savingsGoal / monthlySavings;
            if (monthsNeeded > profileData.targetPeriod) {
                showAlert(`With your current savings rate, you'll need ${Math.ceil(monthsNeeded)} months to reach your goal. Consider increasing your target period or reducing expenses.`, 'warning');
            }
            
            try {
                const response = await fetch('http://localhost:5000/api/profile', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    },
                    body: JSON.stringify(profileData)
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    showAlert('Profile saved successfully!', 'success');
                    
                    // Display suggestions if any
                    if (data.suggestions && data.suggestions.length > 0) {
                        displaySuggestions(data.suggestions);
                    }
                    
                    setTimeout(() => {
                        window.location.href = 'dashboard.html';
                    }, 2000);
                } else {
                    showAlert(data.error || 'Failed to save profile', 'error');
                }
            } catch (error) {
                showAlert('Network error. Please try again.', 'error');
                console.error('Error:', error);
            }
        });
    }
});

function displaySuggestions(suggestions) {
    const container = document.createElement('div');
    container.className = 'suggestions-container';
    container.innerHTML = '<h3>Personalized Suggestions:</h3>';
    
    suggestions.forEach(suggestion => {
        const card = document.createElement('div');
        card.className = 'suggestion-card';
        card.innerHTML = `
            <p>${suggestion.suggestion_text}</p>
            ${suggestion.potential_savings ? `<p class="savings-amount">Potential savings: $${suggestion.potential_savings}</p>` : ''}
        `;
        container.appendChild(card);
    });
    
    document.querySelector('.profile-setup').appendChild(container);
}

function showAlert(message, type) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    
    const form = document.getElementById('profileForm');
    form.parentNode.insertBefore(alertDiv, form);
    
    setTimeout(() => {
        alertDiv.remove();
    }, 3000);
}