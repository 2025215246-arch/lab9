
(function () {

    const get = id => document.getElementById(id);

    let client = null;
    let timer = null;

    function sample() {
        return {
            temperature: Math.round(25 + Math.random() * 20),
            voltage: +(4.8 + Math.random() * 0.4).toFixed(2)
        };
    }

    function display(data) {

        const t = data.temperature;
        const v = data.voltage;

        if (!Number.isFinite(t) || !Number.isFinite(v)) return;

        const warning = t >= 35;

        const text =
            `${t} C | ${v} V | ${warning ? 'HIGH' : 'NORMAL'}`;

        get('reading').textContent = text;

        get('label').setAttribute('value', text);

        get('device').setAttribute(
            'color',
            warning ? '#ff3333' : '#22aa55'
        );
    }

    function stop() {

        clearInterval(timer);

        if (client) {
            const oldClient = client;
            client = null;
            oldClient.end(true);
        }
    }

    // Connect button
    get('connect').addEventListener('click', function () {

        const group = get('group').value.trim();

        if (!/^[a-zA-Z0-9_-]{6,40}$/.test(group)) {

            get('status').textContent =
                'Enter a valid group code';

            return;
        }

        stop();

        if (typeof mqtt === 'undefined') {

            get('status').textContent =
                'MQTT library failed to load';

            return;
        }

        get('status').textContent = 'Connecting to MQTT...';

        const topic = `tec611/lab9/${group}/sensor`;

        try {

            client = mqtt.connect(
                'wss://broker.emqx.io:8084/mqtt',
                {
                    connectTimeout: 10000,
                    reconnectPeriod: 0
                }
            );

        } catch (err) {

            get('status').textContent =
                'Connection error: ' + err.message;

            return;
        }

        const c = client;

        c.on('connect', function () {

            c.subscribe(topic, { qos: 0 }, function (err) {

                if (client !== c) return;

                if (err) {

                    get('status').textContent =
                        'Subscription failed';

                    return;
                }

                get('status').textContent = 'MQTT connected';

                function send() {

                    c.publish(
                        topic,
                        JSON.stringify(sample())
                    );
                }

                send();

                timer = setInterval(send, 2000);
            });
        });

        c.on('message', function (name, message) {

            if (client !== c || name !== topic) return;

            try {

                display(JSON.parse(message.toString()));

            } catch (err) {

                console.error(err);
            }
        });

        c.on('error', function (err) {

            if (client !== c) return;

            get('status').textContent =
                'MQTT error: ' + err.message;
        });

        c.on('close', function () {

            if (client !== c) return;

            clearInterval(timer);

            get('status').textContent = 'MQTT disconnected';
        });
    });

    // Local demo button
    get('simulate').addEventListener('click', function () {

        stop();

        get('status').textContent = 'LOCAL DEMO (no MQTT)';

        display(sample());

        timer = setInterval(function () {

            display(sample());

        }, 2000);
    });

    get('status').textContent = 'System ready';

})();
