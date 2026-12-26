"""Run yt-session-generator with the route cobalt 11.8 asks for.

The pinned cobalt API loads tokens with ``POST /get_pot``. The upstream
imputnet/yt-session-generator webserver only serves ``/token`` and ``/update``,
so pointing YOUTUBE_SESSION_SERVER at it returns 404 forever. This wrapper adds
an in-memory ``/get_pot`` alias for ``/token``; the upstream files are untouched
and the JSON keys (updated, potoken, visitor_data) stay exactly as cobalt
expects.
"""

import logging

import potoken_generator.main as main
import potoken_generator.server as server

# The extractor logs the full poToken at INFO. Keep it out of container logs.
logging.getLogger("extractor").setLevel(logging.WARNING)

_original_get_route_handler = server.PotokenServer.get_route_handler


def get_route_handler(self, route):
    if route == "/get_pot":
        return self.get_potoken
    return _original_get_route_handler(self, route)


server.PotokenServer.get_route_handler = get_route_handler


if __name__ == "__main__":
    main.main()
