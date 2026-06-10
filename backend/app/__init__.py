from flask import Flask
from flask_cors import CORS
from .config import Config


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(app, origins=["http://localhost:3000", "http://127.0.0.1:3000"])

    from .api.course import course_bp
    from .api.simulation import simulation_bp
    from .api.report import report_bp

    app.register_blueprint(course_bp, url_prefix="/api/course")
    app.register_blueprint(simulation_bp, url_prefix="/api/simulation")
    app.register_blueprint(report_bp, url_prefix="/api/report")

    return app
