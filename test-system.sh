#!/bin/bash

echo "🎫 Ticket Generation System Test"
echo "================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Check if server is running
check_server() {
    print_status "Checking if server is running..."
    if curl -s http://localhost:3000/health > /dev/null; then
        print_success "Server is running!"
        return 0
    else
        print_error "Server is not running. Please start it with: npm run dev"
        return 1
    fi
}

# Test health endpoint
test_health() {
    print_status "Testing health endpoint..."
    response=$(curl -s http://localhost:3000/health)
    if [[ $? -eq 0 ]]; then
        print_success "Health check passed"
        echo "Response: $response"
    else
        print_error "Health check failed"
    fi
}

# Register a test user
register_user() {
    print_status "Registering test user..."
    response=$(curl -s -X POST http://localhost:3000/api/auth/register \
        -H "Content-Type: application/json" \
        -d '{"name":"Test Admin","email":"admin@example.com","password":"password123"}')
    
    if [[ $response == *"User registered successfully"* ]]; then
        print_success "User registered successfully"
        # Extract token from response
        TOKEN=$(echo $response | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
        echo "Token: $TOKEN"
        export AUTH_TOKEN=$TOKEN
    else
        print_error "User registration failed"
        echo "Response: $response"
    fi
}

# Login to get token
login_user() {
    print_status "Logging in user..."
    response=$(curl -s -X POST http://localhost:3000/api/auth/login \
        -H "Content-Type: application/json" \
        -d '{"email":"admin@example.com","password":"password123"}')
    
    if [[ $response == *"Login successful"* ]]; then
        print_success "Login successful"
        # Extract token from response
        TOKEN=$(echo $response | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
        echo "Token: $TOKEN"
        export AUTH_TOKEN=$TOKEN
    else
        print_error "Login failed"
        echo "Response: $response"
    fi
}

# Upload CSV file
upload_file() {
    print_status "Uploading CSV file..."
    response=$(curl -s -X POST http://localhost:3000/api/tickets/upload \
        -H "Authorization: Bearer $AUTH_TOKEN" \
        -F "file=@test-attendees.csv" \
        -F "eventName=Tech Conference 2024" \
        -F "eventDate=2024-06-15" \
        -F "eventLocation=Convention Center")
    
    if [[ $response == *"File processed successfully"* ]]; then
        print_success "File uploaded successfully"
        # Extract batch ID from response
        BATCH_ID=$(echo $response | grep -o '"batchId":"[^"]*"' | cut -d'"' -f4)
        echo "Batch ID: $BATCH_ID"
        export BATCH_ID=$BATCH_ID
    else
        print_error "File upload failed"
        echo "Response: $response"
    fi
}

# Generate QR codes and send emails
generate_tickets() {
    print_status "Generating QR codes and sending emails..."
    response=$(curl -s -X POST http://localhost:3000/api/tickets/generate/$BATCH_ID \
        -H "Authorization: Bearer $AUTH_TOKEN")
    
    if [[ $response == *"Ticket generation completed"* ]]; then
        print_success "Ticket generation completed"
        echo "Response: $response"
    else
        print_error "Ticket generation failed"
        echo "Response: $response"
    fi
}

# Get batch summary
get_batch_summary() {
    print_status "Getting batch summary..."
    response=$(curl -s -X GET http://localhost:3000/api/tickets/batch/$BATCH_ID \
        -H "Authorization: Bearer $AUTH_TOKEN")
    
    if [[ $response == *"batchId"* ]]; then
        print_success "Batch summary retrieved"
        echo "Response: $response"
    else
        print_error "Failed to get batch summary"
        echo "Response: $response"
    fi
}

# Get all tickets
get_all_tickets() {
    print_status "Getting all tickets..."
    response=$(curl -s -X GET http://localhost:3000/api/tickets \
        -H "Authorization: Bearer $AUTH_TOKEN")
    
    if [[ $response == *"tickets"* ]]; then
        print_success "Tickets retrieved"
        echo "Response: $response"
    else
        print_error "Failed to get tickets"
        echo "Response: $response"
    fi
}

# Main test sequence
main() {
    echo "Starting comprehensive test..."
    echo ""
    
    # Check if server is running
    if ! check_server; then
        exit 1
    fi
    
    # Test health endpoint
    test_health
    echo ""
    
    # Register user
    register_user
    echo ""
    
    # If registration failed, try login
    if [[ -z "$AUTH_TOKEN" ]]; then
        login_user
        echo ""
    fi
    
    # Upload file
    if [[ -n "$AUTH_TOKEN" ]]; then
        upload_file
        echo ""
        
        # Generate tickets
        if [[ -n "$BATCH_ID" ]]; then
            generate_tickets
            echo ""
            
            # Get batch summary
            get_batch_summary
            echo ""
            
            # Get all tickets
            get_all_tickets
            echo ""
        fi
    fi
    
    echo "🎉 Test completed!"
    echo ""
    echo "📋 Next steps:"
    echo "1. Check the uploads/qr-codes/ directory for generated QR codes"
    echo "2. Check your email for ticket notifications (if SMTP is configured)"
    echo "3. Use MongoDB Compass to view the database"
    echo "4. Test the API endpoints with Postman or curl"
}

# Run the test
main 