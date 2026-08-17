/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define([
  './classes/NS_Library_class.customRequest.Api',
  './classes/NS_Library_class.Log.Api',
  './classes/NS_Library_class.Token.Api',
  'N'
],

  function (
    CustomRequest,
    LogServer,
    TokenServer,
    N
  ) {

    var error = N.error;
    var log = N.log;
    var search = N.search;

    var apiEndPoint = 'https://api.migo.pe/api/v1/';

    var apiEndPointv2 = 'https://api.migo.pe/api/v2/';

    var maxTime = 15;

    function dateToString(date) {
      var year = date.getFullYear();
      var month = date.getMonth() + 1;
      month = month < 10 ? "0" + month : "" + month;

      var day = date.getDate();
      day = day < 10 ? "0" + day : "" + day;

      return year + "-" + month + "-" + day;
    }

    function wrapRequest(request, limit, path, data) {

      if (limit > -1) {
        if (LogServer.getNumberOfRequestDoes(maxTime) >= limit) {
          throw error.create({
            name: 'MAX_LIMIT_PETITIONS',
            message: 'Request limit exceeded(' + limit + '), Try Again.'
          });
        }
      }
      return request.send(path, data);
    }

    function wrapRucInformation(response) {

      var ubigeo = response.ubigeo;

      if (ubigeo) {
        search.create({
          type: 'customrecord_ns_pe_ubigeo',
          columns: ['internalid'],
          filters: [
            ['custrecord_ns_pe_cod', 'is', ubigeo]
          ]
        }).run().each(function (line) {
          ubigeo = line.getValue('internalid');
          return false;
        });
      }

      return {
        success: response.success,
        razonSocial: response.nombre_o_razon_social,
        estadoContribuyente: response.estado_del_contribuyente,
        condicionDomicilio: response.condicion_de_domicilio,
        address: {
          direccion: response.direccion_simple,
          provincia: response.provincia,
          distrito: response.distrito,
          departamento: response.departamento,
          lote: response.lote,
          manzana: response.manzana,
          kilometro: response.kilometro,
          ubigeo: ubigeo,
          tipoVia: response.tipo_de_via,
          nombreVia: response.nombre_de_via,
          tipoZona: response.tipo_de_zona,
          numero: response.numero,
          interior: response.interior
        }
      }
    }


    function API(version) {
      var tokenInformation = TokenServer.getInformation();

      this.token = tokenInformation.token;
      this.limit = tokenInformation.limit;
      if (version == 'v1' || !version)
        this.request = CustomRequest.create(apiEndPoint);
      this.version = 'v1';

      if (version == 'v2') {
        this.request = CustomRequest.create(apiEndPointv2);
        this.version = 'v2';

      }

    }

    API.prototype.connect = function (path, data) {

      var apiReponse = wrapRequest(this.request, this.limit, path, data);

      LogServer.saveLine(path, data, apiReponse);

      return apiReponse;

    }

    API.prototype.verRuc = function (rucNumber) {
      var data = {
        token: this.token,
        ruc: rucNumber
      }
      var response = this.connect('ruc', data);
      if (response.success) {

        return wrapRucInformation(response)

      } else {
        return response;
      }
    }

    API.prototype.verColeccionesDeRucs = function (rucNumberArray) {
      var data = {
        token: this.token,
        ruc: [].concat(rucNumberArray)
      }

      var response = this.connect('ruc/collection', data);

      var arrayReponse = [];

      response.forEach(function (node) {
        if (node.success)
          arrayReponse.push(wrapRucInformation(node));
      })
      return response;
    }

    API.prototype.esBuenContribuyente = function (rucNumber) {
      var data = {
        token: this.token,
        ruc: rucNumber
      }
      return this.connect('ruc/buenos-contribuyentes', data);
    }

    API.prototype.esAgenteRetencion = function (rucNumber) {
      var data = {
        token: this.token,
        ruc: rucNumber
      }
      return this.connect('ruc/agentes-retencion', data);
    }

    API.prototype.esAgentePercepcion = function (rucNumber) {
      var data = {
        token: this.token,
        ruc: rucNumber
      }
      return this.connect('ruc/agentes-percepcion', data);
    }

    API.prototype.verTodaInformacionRuc = function (rucNumber) {

      var response = this.verRuc(rucNumber);

      if (response.success) {
        response.esAgentePercepcion = this.esAgentePercepcion(rucNumber).success;
        response.esAgenteRetencion = this.esAgenteRetencion(rucNumber).success;
        response.esBuenContribuyente = this.esBuenContribuyente(rucNumber).success;
      }
      return response;
    }

    API.prototype.verDNI = function (dni) {
      var data = {
        token: this.token,
        dni: dni
      }
      var response = this.connect('dni', data);
      if (response.success) {

        var arrayNames = response.nombre.split(" ");
        var lastname = arrayNames.slice(0, 2).join(" ");
        var firstname = arrayNames.slice(2, arrayNames.length).join(" ");
        return {
          success: response.success,
          nombres: firstname,
          apellidos: lastname
        }

      } else {
        return response;
      }

    }

    API.prototype.tipoCambio = function (range) {

      var data = {};
      if (range && range.start)
        data["fecha_inicio"] = range.start;

      if (range && range.end)
        data["fecha_fin"] = range.end;

      data["token"] = this.token;

      var currentDate = new Date();

      if (range && range.date) {
        var arrayData = range.date.split('-');
        var day = Number(arrayData[0]);
        var month = Number(arrayData[1]) - 1;
        var year = Number(arrayData[2]);
        currentDate = new Date(year, month, day);

      }

      if (range && range.start && range.end) {
        return this.connect('exchange', data);
      } else {

        data["fecha_fin"] = dateToString(currentDate);

        currentDate.setDate(currentDate.getDate() - 7);
        data["fecha_inicio"] = dateToString(currentDate);

        var rangeDates = this.connect('exchange', data);

        rangeDates = rangeDates.data;

        var lastDate = rangeDates[rangeDates.length - 1];
        lastDate["sucess"] = true;
        lastDate["fecha"] = data["fecha_fin"];

        return lastDate;
      }
    }

    API.prototype.tipoCambioSunat = function (range) {

      var token = this.token;
      var method = 'GET';

      this.request.setMethod(method);
      this.request.setAuthorization(token);

      var data = {};
      if (range && range.start)
        data["fecha_inicio"] = range.start;

      if (range && range.end)
        data["fecha_fin"] = range.end;

      var currentDate = new Date();

      if (range && range.date) {
        var arrayData = range.date.split('-');
        var day = Number(arrayData[0]);
        var month = Number(arrayData[1]) - 1;
        var year = Number(arrayData[2]);
        currentDate = new Date(year, month, day);

      }

      if (range && range.start && range.end) {
        return this.connect('tipo-cambio/sunat/historico?fecha_inicio='
          + data["fecha_inicio"] + "&fecha_fin=" + data["fecha_fin"], {});
      } else {

        data["fecha_fin"] = dateToString(currentDate);

        currentDate.setDate(currentDate.getDate() - 7);
        data["fecha_inicio"] = dateToString(currentDate);

        var rangeDates = this.connect('tipo-cambio/sunat/historico?fecha_inicio='
          + data["fecha_inicio"] + "&fecha_fin=" + data["fecha_fin"], {});

        log.debug('data', rangeDates);

        rangeDates = rangeDates.data;

        var lastDate = rangeDates[rangeDates.length - 1];
        lastDate["sucess"] = true;
        lastDate["fecha"] = data["fecha_fin"];

        return lastDate;
      }

    }

    API.prototype.tipoCambioSbs = function (range) {

      var token = this.token;
      var method = 'GET';

      this.request.setMethod(method);
      this.request.setAuthorization(token);

      var data = {};
      if (range && range.start)
        data["fecha_inicio"] = range.start;

      if (range && range.end)
        data["fecha_fin"] = range.end;

      var currentDate = new Date();

      if (range && range.date) {
        var arrayData = range.date.split('-');
        var day = Number(arrayData[0]);
        var month = Number(arrayData[1]) - 1;
        var year = Number(arrayData[2]);
        currentDate = new Date(year, month, day);

      }

      if (range && range.start && range.end) {
        return this.connect('tipo-cambio/sbs/historico?moneda=USD&fecha_inicio='
          + data["fecha_inicio"] + "&fecha_fin=" + data["fecha_fin"], {});
      } else {

        data["fecha_fin"] = dateToString(currentDate);

        currentDate.setDate(currentDate.getDate() - 7);
        data["fecha_inicio"] = dateToString(currentDate);

        var rangeDates = this.connect('tipo-cambio/sbs/historico?moneda=USD&fecha_inicio='
          + data["fecha_inicio"] + "&fecha_fin=" + data["fecha_fin"], {});

        rangeDates = rangeDates.data;

        var lastDate = rangeDates[rangeDates.length - 1];
        lastDate["sucess"] = true;
        lastDate["fecha"] = data["fecha_fin"];

        return lastDate;
      }

    }

    return {
      open: function (version) { return new API(version) }
    };

  });
