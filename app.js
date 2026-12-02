
const $ = id => document.getElementById(id);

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

    const text = `${t} C | ${v} V | ${warning ? 'HIGH' : 'NORMAL'}`;

    $('reading').textContent = text;
    $('label').setAttribute('value', text);

    $('device').setAttribute(
        'color', warning ? '#ff3333' : '#22aa55'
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

// MQTT connection
$('connect').onclick = function () {

    const group = $('group').value.trim();

    if (!/^[a-zA-Z0-9_-]{6,40}$/.test(group)) {
        $('status').textContent = 'Enter a valid group code';
        return;
    }

    stop();

    if (typeof mqtt === 'undefined') {
        $('status').textContent = 'MQTT library failed to load';
        return;
    }

    $('status').textContent = 'Connecting to MQTT...';

    const topic = `tec611/lab9/${group}/sensor`;

    client = mqtt.connect(
        'wss://broker.emqx.io:8084/mqtt',
        {
            connectTimeout: 10000,
            reconnectPeriod: 0
        }
    );

    const c = client;

    c.on('connect', function () {

        c.subscribe(topic, { qos: 0 }, function (err) {

            if (client !== c) return;

            if (err) {
                $('status').textContent = 'Subscription failed';
                return;
            }

            $('status').textContent = 'MQTT connected';

            function send() {
                c.publish(topic, JSON.stringify(sample()));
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

        $('status').textContent = 'MQTT Error: ' + err.message;
        console.error(err);
    });

    c.on('close', function () {
        if (client !== c) return;

        clearInterval(timer);
        $('status').textContent = 'MQTT disconnected';
    });
};

// Local demonstration
$('simulate').onclick = function () {

    stop();

    $('status').textContent = 'LOCAL DEMO (no MQTT)';

    display(sample());

    timer = setInterval(function () {
        display(sample());
    }, 2000);
};

$('status').textContent = 'System ready';
