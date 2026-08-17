/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */


define(['N'],

  function (N) {

    var search = N.search;

    var documents = {
      'DNI': 2,
      'RUC': 4,
      'PASAPORTE': 5,
      'CARNET_EXTRANJERIA': 3,
      'CEDULA_DIPLOMATICA_IDENTIDAD': 6,
      'OTROS': 1
    }

    function LegalDocument(docType, number) {
      this.docType = docType;
      this.number = "" + number;
    }

    LegalDocument.prototype.is = function (type) {
      return this.docType == documents[type];
    }

    LegalDocument.prototype.validate = function (type) {

      var result = {
        status: true,
        error: ''
      }

      switch (type) {
        case 'DNI': {
          if (this.number.length != 8) {
            result.status = false;
            result.error = 'size';
            result.correct = 8;
          }
          break;
        }
        case 'RUC': {
          if (this.number.length != 11) {
            result.status = false;
            result.error = 'size';
            result.correct = 11;
          } else {
            var ruc = this.number;
            var digUnoDos = "" + ruc[0] + ruc[1];

            if (digUnoDos == 10 || digUnoDos == 15 || digUnoDos == 17 || digUnoDos == 20) {

              var suma = parseInt(ruc[0]) * 5 +
                parseInt(ruc[1]) * 4 +
                parseInt(ruc[2]) * 3 +
                parseInt(ruc[3]) * 2 +
                parseInt(ruc[4]) * 7 +
                parseInt(ruc[5]) * 6 +
                parseInt(ruc[6]) * 5 +
                parseInt(ruc[7]) * 4 +
                parseInt(ruc[8]) * 3 +
                parseInt(ruc[9]) * 2;

              var resultado = parseInt(suma) / 11;

              var resultado = Math.trunc(resultado);

              var resultadoFinal = 11 - (suma - resultado * 11);

              var resultadoFinalTxt = resultadoFinal + '';
              if (resultadoFinalTxt.length > 1) {
                resultadoFinal = resultadoFinalTxt[resultadoFinalTxt.length - 1];
              }
              if (resultadoFinal != ruc[10]) {
                result.status = false;
                result.error = 'format'
              }
            }
          }
          break;
        }
      }
      return result;
    }

    LegalDocument.prototype.isExist = function (input) {

      if (!input.clientRequest) {

        var searchContext = {
          type: input.record,
          columns: ['internalid'],
          filters: [
            [input.field, 'is', this.number],
            'AND',
            ['subsidiary', 'anyof', input.subsidiary],
            'AND',
            ['custentity_ns_doc_type_iden', 'anyof', this.docType]
          ]
        }
        if (input.id) {
          searchContext.filters.push('AND');
          searchContext.filters.push(['internalid', 'noneof', input.id]);
        }

        searchContext = search.create(searchContext).run().getRange(0, 100);

        return searchContext.length > 0
      } else {
        var response = input.clientRequest.documentIsExist({
          record: input.record,
          field: input.field,
          subsidiary: input.subsidiary,
          number: this.number,
          docType: this.docType,
          id: input.id
        });

        if (response.message) throw response.message;

        return response.success;
      }
    }

    return LegalDocument

  });
