using Microsoft.AspNetCore.SignalR;
using System.Threading.Tasks;

namespace SharedDashboard.Hubs
{
    public class DrawHub : Hub
    {
        public async Task SendDrawData(double x, double y, string color, int size, string type)
        {
            // type can be "dot" or "line" etc. For simplicity we forward the coordinates
            await Clients.Others.SendAsync("ReceiveDrawData", x, y, color, size, type);
        }

        public async Task ClearBoard()
        {
            await Clients.All.SendAsync("ClearBoard");
        }
    }
}
