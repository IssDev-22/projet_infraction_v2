from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    LoginView, DashboardView, StatistiquesView,
    InfractionViewSet, VehiculeViewSet,
    CameraViewSet, UtilisateurViewSet,
    TypeInfractionViewSet, StockageView,
    ExportInfractionView, 
)

router = DefaultRouter()
router.register(r'infractions',       InfractionViewSet,     basename='infraction')
router.register(r'vehicules',         VehiculeViewSet,       basename='vehicule')
router.register(r'cameras',           CameraViewSet,         basename='camera')
router.register(r'users',             UtilisateurViewSet,    basename='user')
router.register(r'types-infractions', TypeInfractionViewSet, basename='type-infraction')

urlpatterns = [
    path('login/',           LoginView.as_view(),        name='login'),
    path('dashboard/',       DashboardView.as_view(),    name='dashboard'),
    path('stats/',           StatistiquesView.as_view(), name='stats'),
    path('stockage/',        StockageView.as_view(),     name='stockage'),
    path('stockage/purger/', StockageView.as_view(),     name='stockage-purger'),

    path('export/',              ExportInfractionView.as_view(), name='export'),
    path('export/<str:fmt>/',    ExportInfractionView.as_view(), name='export-fmt'),
    path('', include(router.urls)),
]