/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope Public
 */
var FILE, LOG;
define(["N/file", "N/log"], runSuitelet);

function runSuitelet(file, log) {

    FILE = file;
    LOG = log;
    var returnObj = {};
    returnObj.onRequest = execute;
    return returnObj;
}

function execute(context) {
    var method = context.request.method;
    LOG.error("method", method);

    if (method == 'GET') {

        var idcontenido = context.request.parameters.idcontenido;
        LOG.error("context.request", context.request);

        var fileObj = FILE.load({
            id: idcontenido
        });
        var docType = fileObj.fileType;
        var xml = fileObj.getContents();
        LOG.error("docType", docType);


        if (docType == 'FREEMARKER' || docType == 'XMLDOC' || docType == 'PLAINTEXT') {
            context.response.setHeader('Content-Type', 'text/plain; charset=utf-8');
            context.response.write(xml);
            LOG.error("xml", xml);

        } else {
            context.response.setHeader({
                name: 'Content-Type',
                value: 'application/pdf'
            });
            context.response.write(xml);
            LOG.error("xml", xml);
        }
    }
    return;
}
