import os
import json
import http.server
import socketserver
from urllib.parse import urlparse

PORT = 8080
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_FILE = os.path.join(BASE_DIR, 'data', 'sales_data.json')
SECURITY_FILE = os.path.join(BASE_DIR, 'data', 'admin_security.json')

def load_security():
    if not os.path.exists(SECURITY_FILE):
        sec = {"admin_pin": "8888"}
        with open(SECURITY_FILE, 'w', encoding='utf-8') as f:
            json.dump(sec, f, indent=2)
        return sec
    with open(SECURITY_FILE, 'r', encoding='utf-8') as f:
        return json.load(f)

def save_security(sec):
    with open(SECURITY_FILE, 'w', encoding='utf-8') as f:
        json.dump(sec, f, indent=2)

def load_sales_data():
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            pass
    return {}

class RESTRequestHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE_DIR, **kwargs)

    def _set_response(self, status=200, content_type='application/json'):
        self.send_response(status)
        self.send_header('Content-Type', content_type)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.end_headers()

    def do_OPTIONS(self):
        self._set_response(200)

    def do_GET(self):
        parsed = urlparse(self.path)
        dataset = load_sales_data()

        # GET /api/data - Full active dataset
        if parsed.path == '/api/data':
            self._set_response(200)
            self.wfile.write(json.dumps(dataset).encode('utf-8'))

        # Endpoints matching the travel-sim-dashboard Postman Collection:
        elif parsed.path in ['/api/users', '/users', '/get-users']:
            users = dataset.get('top_users', dataset.get('users', []))
            self._set_response(200)
            self.wfile.write(json.dumps({"name": "get users", "users": users, "count": len(users)}).encode('utf-8'))

        elif parsed.path in ['/api/destinations', '/destinations', '/get-destinations']:
            destinations = dataset.get('regions', dataset.get('destinations', []))
            self._set_response(200)
            self.wfile.write(json.dumps({"name": "get destinations", "destinations": destinations, "count": len(destinations)}).encode('utf-8'))

        elif parsed.path in ['/api/orders', '/orders', '/get-orders']:
            orders = dataset.get('recent_orders', dataset.get('orders', []))
            self._set_response(200)
            self.wfile.write(json.dumps({"name": "get orders", "orders": orders, "count": len(orders)}).encode('utf-8'))

        elif parsed.path in ['/api/products', '/products', '/get-products']:
            products = dataset.get('products', [])
            self._set_response(200)
            self.wfile.write(json.dumps({"name": "get products", "products": products, "count": len(products)}).encode('utf-8'))

        else:
            super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        content_length = int(self.headers.get('Content-Length', 0))
        post_data_raw = self.rfile.read(content_length).decode('utf-8')

        try:
            body = json.loads(post_data_raw) if post_data_raw else {}
        except Exception as e:
            self._set_response(400)
            self.wfile.write(json.dumps({"error": "Invalid JSON POST payload", "detail": str(e)}).encode('utf-8'))
            return

        # POST /api/verify-pin
        if parsed.path == '/api/verify-pin':
            sec = load_security()
            pin = str(body.get('pin', '')).strip()
            if pin == sec.get('admin_pin', '8888'):
                self._set_response(200)
                self.wfile.write(json.dumps({
                    "success": True,
                    "message": "POST verification successful",
                    "role": "admin",
                    "session_token": "admin_auth_token_8888"
                }).encode('utf-8'))
            else:
                self._set_response(401)
                self.wfile.write(json.dumps({
                    "success": False,
                    "error": "Invalid Security PIN"
                }).encode('utf-8'))

        # POST /api/sync-data (Handles standard JSON & Postman Collection Schema)
        elif parsed.path == '/api/sync-data':
            dataset = body.get('dataset', body)

            if isinstance(dataset, dict) and "info" in dataset and "item" in dataset:
                collection_name = dataset.get("info", {}).get("name", "travel-sim-dashboard")
                existing = load_sales_data()
                existing["meta"] = existing.get("meta", {})
                existing["meta"]["postman_collection"] = collection_name
                dataset = existing

            if not dataset or not isinstance(dataset, dict):
                self._set_response(400)
                self.wfile.write(json.dumps({"error": "Missing valid JSON dataset in POST payload"}).encode('utf-8'))
                return

            try:
                os.makedirs(os.path.dirname(DATA_FILE), exist_ok=True)
                with open(DATA_FILE, 'w', encoding='utf-8') as f:
                    json.dump(dataset, f, indent=2)
                
                self._set_response(200)
                self.wfile.write(json.dumps({
                    "success": True,
                    "message": "Dataset successfully POST-synced and saved to server disk (data/sales_data.json)",
                    "summary": dataset.get("summary", {})
                }).encode('utf-8'))
            except Exception as ex:
                self._set_response(500)
                self.wfile.write(json.dumps({"error": "Failed to write data file", "detail": str(ex)}).encode('utf-8'))

        # POST /api/orders
        elif parsed.path == '/api/orders':
            dataset = load_sales_data()
            if not dataset:
                self._set_response(404)
                self.wfile.write(json.dumps({"error": "Dataset file not found"}).encode('utf-8'))
                return

            try:
                amount = float(body.get('amount', 29.99))
                customer = body.get('customer', 'Guest Customer')
                plan = body.get('plan', 'Travel eSIM Data Pass')
                region = body.get('region', 'North America')
                order_id = f"ORD-{os.urandom(3).hex().upper()}"

                summary = dataset.setdefault('summary', {})
                summary['total_revenue'] = summary.get('total_revenue', 0.0) + amount
                summary['total_orders'] = summary.get('total_orders', 0) + 1
                if summary['total_orders'] > 0:
                    summary['avg_order_value'] = summary['total_revenue'] / summary['total_orders']

                new_order = {
                    "id": order_id,
                    "customer": customer,
                    "email": f"{customer.lower().replace(' ', '.')}@live.io",
                    "region": region,
                    "plan": plan,
                    "amount": amount,
                    "status": "Completed",
                    "time": "Just now",
                    "channel": "API POST Stream"
                }

                orders_list = dataset.setdefault('recent_orders', [])
                orders_list.insert(0, new_order)
                if len(orders_list) > 10:
                    orders_list.pop()

                with open(DATA_FILE, 'w', encoding='utf-8') as f:
                    json.dump(dataset, f, indent=2)

                self._set_response(200)
                self.wfile.write(json.dumps({
                    "success": True,
                    "message": f"New order {order_id} recorded via HTTP POST",
                    "order": new_order,
                    "summary": summary
                }).encode('utf-8'))
            except Exception as ex:
                self._set_response(500)
                self.wfile.write(json.dumps({"error": "Failed to record order", "detail": str(ex)}).encode('utf-8'))

        # POST /api/update-pin
        elif parsed.path == '/api/update-pin':
            sec = load_security()
            current_pin = str(body.get('current_pin', '')).strip()
            new_pin = str(body.get('new_pin', '')).strip()

            if current_pin != sec.get('admin_pin', '8888'):
                self._set_response(401)
                self.wfile.write(json.dumps({"error": "Current Admin PIN is incorrect"}).encode('utf-8'))
                return

            if not new_pin or len(new_pin) != 4 or not new_pin.isdigit():
                self._set_response(400)
                self.wfile.write(json.dumps({"error": "New PIN must be 4 digits"}).encode('utf-8'))
                return

            sec['admin_pin'] = new_pin
            save_security(sec)
            self._set_response(200)
            self.wfile.write(json.dumps({"success": True, "message": "Admin PIN updated on server"}).encode('utf-8'))

        else:
            self._set_response(404)
            self.wfile.write(json.dumps({"error": "Endpoint not found"}).encode('utf-8'))

class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True

if __name__ == '__main__':
    load_security()
    print(f"Sales Analytics REST API Server running at http://localhost:{PORT}")
    with ReusableTCPServer(("", PORT), RESTRequestHandler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("Stopping server.")
