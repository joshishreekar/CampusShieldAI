
def test_localhost_host_is_allowed(client):
    response = client.get(
        "/",
        headers={"host": "localhost"},
    )

    assert response.status_code == 200


def test_untrusted_host_is_rejected(client):
    response = client.get(
        "/",
        headers={"host": "evil.example"},
    )

    assert response.status_code == 400
