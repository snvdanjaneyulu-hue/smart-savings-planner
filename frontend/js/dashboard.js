document.addEventListener('DOMContentLoaded', async function () {
    console.log('Dashboard loaded...');

    const token = localStorage.getItem('token');

    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    await loadDashboardData();

    const goalForm = document.getElementById('goalForm');
    if (goalForm) {
        goalForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const goalData = {
                goalName: document.getElementById('goalName').value,
                targetAmount: parseFloat(document.getElementById('targetAmount').value) || 0,
                targetDate: document.getElementById('targetDate').value
            };

            try {
                const response = await fetch('http://localhost:5000/api/goals', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(goalData)
                });

                const data = await response.json();

                if (response.ok) {
                    showAlert('Goal created successfully!', 'success');
                    goalForm.reset();
                    await loadDashboardData();
                } else {
                    showAlert(data.error || 'Failed to create goal', 'error');
                }

            } catch (error) {
                console.error(error);
                showAlert('Network error. Please try again.', 'error');
            }
        });
    }
});

async function loadDashboardData() {
    try {
        const token = localStorage.getItem('token');

        const response = await fetch('http://localhost:5000/api/dashboard', {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            localStorage.clear();
            window.location.href = 'login.html';
            return;
        }

        if (!response.ok) {
            throw new Error(`Server Error: ${response.status}`);
        }

        const data = await response.json();

        if (!data.profile) {
            throw new Error('Profile not completed. Please update your profile.');
        }

        updateDashboard(data);

    } catch (error) {
        console.error(error);
        showAlert(error.message, 'error');
    }
}

function updateDashboard(data) {
    try {
        const income = Number(data.profile.monthly_income) || 0;
        const expenses = Number(data.profile.monthly_expenses) || 0;
        const goal = Number(data.profile.savings_goal) || 0;
        const monthlySavings = Number(data.calculations?.monthlySavings) || 0;

        document.getElementById('monthlyIncome').textContent = `$${income.toFixed(2)}`;
        document.getElementById('monthlyExpenses').textContent = `$${expenses.toFixed(2)}`;
        document.getElementById('monthlySavings').textContent = `$${monthlySavings.toFixed(2)}`;
        document.getElementById('savingsGoal').textContent = `$${goal.toFixed(2)}`;
        document.getElementById('targetPeriod').textContent = `Target: ${data.profile.target_period || 0} months`;

        // ✅ Correct progress calculation
        let progress = 0;
        if (goal > 0) {
            progress = (monthlySavings / goal) * 100;
        }

        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');

        if (progressFill && progressText) {
            progressFill.style.width = `${Math.min(progress, 100)}%`;
            progressText.textContent = `${progress.toFixed(1)}% of goal achievable per month`;
        }

        // Timeline alert
        const timelineAlert = document.getElementById('timelineAlert');
        if (timelineAlert && data.calculations) {
            if (data.calculations.isOnTrack) {
                timelineAlert.className = 'alert alert-success';
                timelineAlert.textContent =
                    `Great! You're on track to reach your goal in ${data.calculations.monthsNeeded} months.`;
            } else {
                timelineAlert.className = 'alert alert-warning';
                timelineAlert.textContent =
                    `You need ${data.calculations.monthsNeeded} months to reach your goal.`;
            }
            timelineAlert.style.display = 'block';
        }

        // Suggestions
        const suggestionsContainer = document.getElementById('suggestions');
        if (suggestionsContainer) {
            suggestionsContainer.innerHTML = '';

            if (data.suggestions && data.suggestions.length > 0) {
                data.suggestions.forEach(suggestion => {
                    const card = document.createElement('div');
                    card.className = 'suggestion-card';
                    card.innerHTML = `
                        <h4>${suggestion.category || 'General Tip'}</h4>
                        <p>${suggestion.suggestion_text}</p>
                        ${suggestion.potential_savings ?
                            `<p class="savings-amount">Potential savings: $${suggestion.potential_savings}</p>` : ''}
                    `;
                    suggestionsContainer.appendChild(card);
                });
            } else {
                suggestionsContainer.innerHTML =
                    '<p>No suggestions available at the moment.</p>';
            }
        }

        document.getElementById('username').textContent =
            localStorage.getItem('username') || 'User';

    } catch (error) {
        console.error(error);
        showAlert('Error displaying dashboard data', 'error');
    }
}

function showAlert(message, type) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;

    const container = document.querySelector('.dashboard');
    if (container) {
        container.insertBefore(alertDiv, container.firstChild);
    }

    setTimeout(() => {
        alertDiv.remove();
    }, 4000);
}