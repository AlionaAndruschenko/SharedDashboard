using Microsoft.AspNetCore.Mvc;

namespace SharedDashboard.Controllers
{
    public class HomeController : Controller
    {
        public IActionResult Index()
        {
            return View();
        }
    }
}
